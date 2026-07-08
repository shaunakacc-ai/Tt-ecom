import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getStripe } from "@/lib/stripe";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const productIds: string[] = Array.isArray(body?.productIds)
    ? body.productIds.filter((id: unknown): id is string => typeof id === "string")
    : [];
  const discountCode: string | undefined =
    typeof body?.discountCode === "string" && body.discountCode.trim()
      ? body.discountCode.trim().toUpperCase()
      : undefined;

  if (productIds.length === 0) {
    return NextResponse.json({ error: "Your cart is empty" }, { status: 400 });
  }

  const products = await db.product.findMany({
    where: { id: { in: productIds }, published: true },
  });
  if (products.length === 0) {
    return NextResponse.json({ error: "No valid products in cart" }, { status: 400 });
  }

  const owned = await db.orderItem.findMany({
    where: {
      productId: { in: products.map((p) => p.id) },
      order: { userId: session.user.id, status: "PAID" },
    },
    select: { productId: true },
  });
  const ownedIds = new Set(owned.map((o) => o.productId));
  const toBuy = products.filter((p) => !ownedIds.has(p.id));

  if (toBuy.length === 0) {
    return NextResponse.json(
      { error: "You already own all of these resources" },
      { status: 400 },
    );
  }

  const subtotal = toBuy.reduce((sum, p) => sum + p.priceCents, 0);

  let discount: { id: string; type: string; amount: number } | null = null;
  if (discountCode) {
    const code = await db.discountCode.findUnique({ where: { code: discountCode } });
    if (
      code &&
      code.active &&
      (!code.expiresAt || code.expiresAt > new Date()) &&
      (code.maxUses == null || code.usedCount < code.maxUses)
    ) {
      discount = code;
    }
  }

  const total = discount
    ? discount.type === "PERCENT"
      ? Math.round(subtotal * (1 - discount.amount / 100))
      : Math.max(0, subtotal - discount.amount)
    : subtotal;

  const order = await db.order.create({
    data: {
      userId: session.user.id,
      status: "PENDING",
      totalCents: total,
      currency: toBuy[0].currency,
      discountCodeId: discount?.id,
      items: {
        create: toBuy.map((p) => ({ productId: p.id, priceCents: p.priceCents })),
      },
    },
  });

  const appUrl = process.env.APP_URL || "http://localhost:3000";

  let stripe;
  try {
    stripe = getStripe();
  } catch {
    return NextResponse.json(
      { error: "Payments are not configured yet. Set STRIPE_SECRET_KEY." },
      { status: 500 },
    );
  }

  let discounts: { coupon: string }[] | undefined;
  if (discount) {
    const coupon = await stripe.coupons.create(
      discount.type === "PERCENT"
        ? { percent_off: discount.amount, duration: "once" }
        : { amount_off: discount.amount, currency: toBuy[0].currency, duration: "once" },
    );
    discounts = [{ coupon: coupon.id }];
  }

  const checkoutSession = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: session.user.email ?? undefined,
    line_items: toBuy.map((p) => ({
      quantity: 1,
      price_data: {
        currency: p.currency,
        unit_amount: p.priceCents,
        product_data: { name: p.title },
      },
    })),
    discounts,
    metadata: { orderId: order.id },
    success_url: `${appUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/cart`,
  });

  await db.order.update({
    where: { id: order.id },
    data: { stripeSessionId: checkoutSession.id },
  });

  return NextResponse.json({ url: checkoutSession.url });
}

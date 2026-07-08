import Link from "next/link";
import { db } from "@/lib/db";
import { getStripe } from "@/lib/stripe";
import { markOrderPaid } from "@/lib/orders";
import { formatPrice } from "@/lib/format";
import { ClearCartOnMount } from "@/components/clear-cart-on-mount";

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id } = await searchParams;

  if (!session_id) {
    return <Message text="No checkout session was found." />;
  }

  const order = await db.order.findUnique({
    where: { stripeSessionId: session_id },
    include: { items: { include: { product: true } } },
  });

  if (!order) {
    return <Message text="We couldn't find that order." />;
  }

  if (order.status !== "PAID") {
    try {
      const stripe = getStripe();
      const checkoutSession = await stripe.checkout.sessions.retrieve(session_id);
      if (checkoutSession.payment_status === "paid") {
        const paymentIntentId =
          typeof checkoutSession.payment_intent === "string"
            ? checkoutSession.payment_intent
            : (checkoutSession.payment_intent?.id ?? null);
        await markOrderPaid(order.id, paymentIntentId);
      }
    } catch {
      // Stripe not configured or lookup failed — fall back to whatever the
      // webhook has already recorded in the database.
    }
  }

  const finalOrder = await db.order.findUnique({
    where: { id: order.id },
    include: { items: { include: { product: true } } },
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      {finalOrder?.status === "PAID" && <ClearCartOnMount />}
      <h1 className="text-2xl font-semibold">
        {finalOrder?.status === "PAID" ? "Thank you for your order!" : "Payment processing"}
      </h1>
      <p className="mt-2 text-black/60 dark:text-white/60">
        {finalOrder?.status === "PAID"
          ? "Your resources are ready to download from your account."
          : "We're still confirming your payment. This can take a few seconds — refresh or check your account shortly."}
      </p>

      <ul className="mt-8 flex flex-col gap-3">
        {finalOrder?.items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between rounded-lg border border-black/10 p-4 dark:border-white/10"
          >
            <span>{item.product.title}</span>
            <span className="text-sm text-black/60 dark:text-white/60">
              {formatPrice(item.priceCents, finalOrder.currency)}
            </span>
          </li>
        ))}
      </ul>

      <Link
        href="/account"
        className="mt-8 inline-block rounded-md bg-foreground px-4 py-2 text-background hover:opacity-90"
      >
        Go to your downloads
      </Link>
    </div>
  );
}

function Message({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <p>{text}</p>
      <Link href="/shop" className="mt-4 inline-block underline">
        Back to shop
      </Link>
    </div>
  );
}

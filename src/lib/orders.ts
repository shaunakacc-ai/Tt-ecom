import { db } from "@/lib/db";
import { sendEmail, renderOrderReceiptEmail } from "@/lib/email";

export async function markOrderPaid(
  orderId: string,
  paymentIntentId?: string | null,
) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { product: true } },
      user: true,
    },
  });
  if (!order) return null;
  if (order.status === "PAID") return order;

  const updated = await db.order.update({
    where: { id: orderId },
    data: {
      status: "PAID",
      stripePaymentIntentId: paymentIntentId ?? undefined,
    },
  });

  if (order.discountCodeId) {
    await db.discountCode.update({
      where: { id: order.discountCodeId },
      data: { usedCount: { increment: 1 } },
    });
  }

  await sendEmail({
    to: order.user.email,
    subject: "Your order receipt",
    html: renderOrderReceiptEmail({
      id: order.id,
      totalCents: order.totalCents,
      currency: order.currency,
      items: order.items.map((item) => ({
        title: item.product.title,
        priceCents: item.priceCents,
      })),
    }),
  });

  return updated;
}

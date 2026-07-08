import { db } from "@/lib/db";

export async function userHasPurchased(userId: string, productId: string) {
  const count = await db.orderItem.count({
    where: {
      productId,
      order: { userId, status: "PAID" },
    },
  });
  return count > 0;
}

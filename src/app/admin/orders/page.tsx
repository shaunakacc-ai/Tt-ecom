import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";

export default async function AdminOrdersPage() {
  const orders = await db.order.findMany({
    include: { user: true, items: { include: { product: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <h2 className="text-lg font-semibold">Orders</h2>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-black/10 text-black/60 dark:border-white/10 dark:text-white/60">
              <th className="py-2">Date</th>
              <th className="py-2">Customer</th>
              <th className="py-2">Items</th>
              <th className="py-2">Total</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-b border-black/5 align-top dark:border-white/5">
                <td className="py-2 pr-4 whitespace-nowrap">
                  {order.createdAt.toLocaleDateString("en-GB")}
                </td>
                <td className="py-2 pr-4">{order.user.email}</td>
                <td className="py-2 pr-4">
                  {order.items.map((item) => item.product.title).join(", ")}
                </td>
                <td className="py-2 pr-4 whitespace-nowrap">
                  {formatPrice(order.totalCents, order.currency)}
                </td>
                <td className="py-2">{order.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

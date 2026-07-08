import { auth } from "@/auth";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/format";

export default async function AccountPage() {
  const session = await auth();
  // Route is protected by proxy.ts, but guard defensively.
  if (!session?.user) return null;

  const orders = await db.order.findMany({
    where: { userId: session.user.id },
    include: { items: { include: { product: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-semibold">My account</h1>
      <p className="mt-1 text-black/60 dark:text-white/60">{session.user.email}</p>

      <h2 className="mt-10 text-xl font-semibold">Order history</h2>

      {orders.length === 0 ? (
        <p className="mt-4 text-black/60 dark:text-white/60">
          You haven&apos;t bought anything yet.
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-6">
          {orders.map((order) => (
            <li
              key={order.id}
              className="rounded-lg border border-black/10 p-4 dark:border-white/10"
            >
              <div className="flex items-center justify-between text-sm text-black/60 dark:text-white/60">
                <span>{order.createdAt.toLocaleDateString("en-GB")}</span>
                <span className="uppercase">{order.status}</span>
              </div>

              <ul className="mt-3 flex flex-col gap-2">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-4"
                  >
                    <span>{item.product.title}</span>
                    {order.status === "PAID" ? (
                      <a
                        href={`/api/download/${item.id}`}
                        className="shrink-0 rounded-md border border-black/15 px-3 py-1.5 text-sm hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
                      >
                        Download
                      </a>
                    ) : (
                      <span className="shrink-0 text-sm text-black/40 dark:text-white/40">
                        Pending
                      </span>
                    )}
                  </li>
                ))}
              </ul>

              <div className="mt-3 text-right text-sm font-medium">
                Total: {formatPrice(order.totalCents, order.currency)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

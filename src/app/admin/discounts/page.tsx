import Link from "next/link";
import { db } from "@/lib/db";
import { toggleDiscountActive, deleteDiscount } from "./actions";

export default async function AdminDiscountsPage() {
  const codes = await db.discountCode.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Discount codes</h2>
        <Link
          href="/admin/discounts/new"
          className="rounded-md bg-foreground px-4 py-2 text-sm text-background hover:opacity-90"
        >
          New code
        </Link>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead>
            <tr className="border-b border-black/10 text-black/60 dark:border-white/10 dark:text-white/60">
              <th className="py-2">Code</th>
              <th className="py-2">Discount</th>
              <th className="py-2">Uses</th>
              <th className="py-2">Expires</th>
              <th className="py-2">Status</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {codes.map((code) => (
              <tr key={code.id} className="border-b border-black/5 dark:border-white/5">
                <td className="py-2 pr-4 font-mono">{code.code}</td>
                <td className="py-2 pr-4">
                  {code.type === "PERCENT"
                    ? `${code.amount}%`
                    : `£${(code.amount / 100).toFixed(2)}`}
                </td>
                <td className="py-2 pr-4">
                  {code.usedCount}
                  {code.maxUses ? ` / ${code.maxUses}` : ""}
                </td>
                <td className="py-2 pr-4">
                  {code.expiresAt ? code.expiresAt.toLocaleDateString("en-GB") : "—"}
                </td>
                <td className="py-2 pr-4">{code.active ? "Active" : "Inactive"}</td>
                <td className="py-2">
                  <div className="flex items-center gap-3">
                    <form action={toggleDiscountActive.bind(null, code.id, !code.active)}>
                      <button type="submit" className="underline">
                        {code.active ? "Deactivate" : "Activate"}
                      </button>
                    </form>
                    <form action={deleteDiscount.bind(null, code.id)}>
                      <button type="submit" className="text-red-600 underline">
                        Delete
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

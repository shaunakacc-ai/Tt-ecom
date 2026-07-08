import Link from "next/link";
import { db } from "@/lib/db";
import { formatPrice, levelLabel } from "@/lib/format";
import { togglePublish, deleteProduct } from "./actions";

export default async function AdminProductsPage() {
  const products = await db.product.findMany({
    include: { subject: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Products</h2>
        <Link
          href="/admin/products/new"
          className="rounded-md bg-foreground px-4 py-2 text-sm text-background hover:opacity-90"
        >
          New product
        </Link>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-black/10 text-black/60 dark:border-white/10 dark:text-white/60">
              <th className="py-2">Title</th>
              <th className="py-2">Subject</th>
              <th className="py-2">Level</th>
              <th className="py-2">Price</th>
              <th className="py-2">Status</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-b border-black/5 dark:border-white/5">
                <td className="py-2 pr-4">{product.title}</td>
                <td className="py-2 pr-4">{product.subject.name}</td>
                <td className="py-2 pr-4">
                  {levelLabel(product.level)} &middot; {product.examBoard}
                </td>
                <td className="py-2 pr-4">
                  {formatPrice(product.priceCents, product.currency)}
                </td>
                <td className="py-2 pr-4">
                  {product.published ? "Published" : "Unpublished"}
                </td>
                <td className="py-2">
                  <div className="flex items-center gap-3">
                    <Link href={`/admin/products/${product.id}/edit`} className="underline">
                      Edit
                    </Link>
                    <form action={togglePublish.bind(null, product.id, !product.published)}>
                      <button type="submit" className="underline">
                        {product.published ? "Unpublish" : "Publish"}
                      </button>
                    </form>
                    <form action={deleteProduct.bind(null, product.id)}>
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

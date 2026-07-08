import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/require-admin";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdminSession();
  if (!session) redirect("/login?callbackUrl=/admin");

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Admin</h1>
      <nav className="mt-4 flex gap-4 border-b border-black/10 pb-2 text-sm dark:border-white/10">
        <Link href="/admin/products" className="hover:underline">
          Products
        </Link>
        <Link href="/admin/orders" className="hover:underline">
          Orders
        </Link>
        <Link href="/admin/discounts" className="hover:underline">
          Discount codes
        </Link>
      </nav>
      <div className="mt-6">{children}</div>
    </div>
  );
}

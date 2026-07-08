import {
  listProducts,
  listSubjects,
  listExamBoards,
  listTiers,
} from "@/lib/products";
import { ProductCard } from "@/components/product-card";

export const metadata = {
  title: "Shop — GCSE & A-Level Resources",
};

type SearchParams = {
  subject?: string;
  level?: string;
  examBoard?: string;
  tier?: string;
  q?: string;
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const filters = await searchParams;

  const [products, subjects, examBoards, tiers] = await Promise.all([
    listProducts(filters),
    listSubjects(),
    listExamBoards(),
    listTiers(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Shop</h1>

      <form className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5" method="get">
        <input
          type="search"
          name="q"
          placeholder="Search resources…"
          defaultValue={filters.q ?? ""}
          className="col-span-2 rounded-md border border-black/15 px-3 py-2 text-sm sm:col-span-3 md:col-span-2 dark:border-white/20"
        />

        <select
          name="subject"
          defaultValue={filters.subject ?? ""}
          className="rounded-md border border-black/15 px-3 py-2 text-sm dark:border-white/20"
        >
          <option value="">All subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          name="level"
          defaultValue={filters.level ?? ""}
          className="rounded-md border border-black/15 px-3 py-2 text-sm dark:border-white/20"
        >
          <option value="">All levels</option>
          <option value="GCSE">GCSE</option>
          <option value="A_LEVEL">A-Level</option>
        </select>

        <select
          name="examBoard"
          defaultValue={filters.examBoard ?? ""}
          className="rounded-md border border-black/15 px-3 py-2 text-sm dark:border-white/20"
        >
          <option value="">All exam boards</option>
          {examBoards.map((board) => (
            <option key={board} value={board}>
              {board}
            </option>
          ))}
        </select>

        {tiers.length > 0 && (
          <select
            name="tier"
            defaultValue={filters.tier ?? ""}
            className="rounded-md border border-black/15 px-3 py-2 text-sm dark:border-white/20"
          >
            <option value="">All tiers</option>
            {tiers.map((tier) => (
              <option key={tier} value={tier}>
                {tier}
              </option>
            ))}
          </select>
        )}

        <button
          type="submit"
          className="rounded-md bg-foreground px-4 py-2 text-sm text-background hover:opacity-90"
        >
          Filter
        </button>
      </form>

      {products.length === 0 ? (
        <p className="mt-10 text-black/60 dark:text-white/60">
          No resources match those filters yet.
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

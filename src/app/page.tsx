import Link from "next/link";
import { db } from "@/lib/db";
import { listSubjects } from "@/lib/products";
import { ProductCard } from "@/components/product-card";

export default async function Home() {
  const [subjects, featured] = await Promise.all([
    listSubjects(),
    db.product.findMany({
      where: { published: true },
      include: { subject: true, reviews: true },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  return (
    <div>
      <section className="border-b border-black/10 bg-zinc-50 dark:border-white/10 dark:bg-zinc-900">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center sm:text-left">
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
            Revision resources that get you the grade
          </h1>
          <p className="mt-4 max-w-xl text-lg text-black/70 dark:text-white/70">
            Instantly downloadable GCSE and A-Level notes, question packs, and
            past-paper style practice, written for AQA, Edexcel, OCR and WJEC
            specifications.
          </p>
          <Link
            href="/shop"
            className="mt-8 inline-block rounded-md bg-foreground px-6 py-3 font-medium text-background hover:opacity-90"
          >
            Browse the shop
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-xl font-semibold">Browse by subject</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {subjects.map((subject) => (
            <Link
              key={subject.id}
              href={`/shop?subject=${subject.slug}`}
              className="rounded-full border border-black/15 px-4 py-1.5 text-sm hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
            >
              {subject.name}
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="text-xl font-semibold">Newest resources</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}

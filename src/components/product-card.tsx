import Link from "next/link";
import { formatPrice, levelLabel } from "@/lib/format";
import { averageRating } from "@/lib/products";

type ProductCardData = {
  slug: string;
  title: string;
  level: string;
  examBoard: string;
  tier: string | null;
  priceCents: number;
  currency: string;
  subject: { name: string };
  reviews: { rating: number }[];
};

export function ProductCard({ product }: { product: ProductCardData }) {
  const rating = averageRating(product.reviews);

  return (
    <Link
      href={`/shop/${product.slug}`}
      className="flex flex-col gap-2 rounded-lg border border-black/10 p-4 transition hover:shadow-md dark:border-white/10"
    >
      <span className="text-xs font-medium uppercase tracking-wide text-black/50 dark:text-white/50">
        {product.subject.name} &middot; {levelLabel(product.level)} &middot;{" "}
        {product.examBoard}
        {product.tier ? ` · ${product.tier}` : ""}
      </span>
      <h3 className="font-semibold">{product.title}</h3>
      {rating !== null && (
        <span className="text-sm text-black/60 dark:text-white/60">
          {"★".repeat(Math.round(rating))}
          {"☆".repeat(5 - Math.round(rating))} ({product.reviews.length})
        </span>
      )}
      <span className="mt-auto pt-2 font-semibold">
        {formatPrice(product.priceCents, product.currency)}
      </span>
    </Link>
  );
}

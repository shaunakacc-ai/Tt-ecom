import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { auth } from "@/auth";
import { formatPrice, levelLabel } from "@/lib/format";
import { averageRating } from "@/lib/products";
import { userHasPurchased } from "@/lib/entitlements";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { ReviewForm } from "@/components/review-form";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const product = await db.product.findUnique({
    where: { slug, published: true },
    include: {
      subject: true,
      reviews: { include: { user: true }, orderBy: { createdAt: "desc" } },
    },
  });

  if (!product) notFound();

  const session = await auth();
  const purchased = session?.user
    ? await userHasPurchased(session.user.id, product.id)
    : false;

  const myReview = session?.user
    ? product.reviews.find((r) => r.userId === session.user.id)
    : undefined;

  const rating = averageRating(product.reviews);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <span className="text-xs font-medium uppercase tracking-wide text-black/50 dark:text-white/50">
        {product.subject.name} &middot; {levelLabel(product.level)} &middot;{" "}
        {product.examBoard}
        {product.tier ? ` · ${product.tier}` : ""}
      </span>
      <h1 className="mt-2 text-3xl font-semibold">{product.title}</h1>

      {rating !== null && (
        <p className="mt-2 text-sm text-black/60 dark:text-white/60">
          {"★".repeat(Math.round(rating))}
          {"☆".repeat(5 - Math.round(rating))} &middot; {product.reviews.length}{" "}
          review{product.reviews.length !== 1 ? "s" : ""}
        </p>
      )}

      <p className="mt-6 whitespace-pre-line text-black/80 dark:text-white/80">
        {product.description}
      </p>

      <div className="mt-8 flex items-center gap-4">
        <span className="text-2xl font-semibold">
          {formatPrice(product.priceCents, product.currency)}
        </span>
        {purchased ? (
          <span className="rounded-md bg-green-600/10 px-4 py-2 text-sm font-medium text-green-700 dark:text-green-400">
            You own this — see it in{" "}
            <a href="/account" className="underline">
              your account
            </a>
          </span>
        ) : (
          <AddToCartButton
            item={{
              productId: product.id,
              slug: product.slug,
              title: product.title,
              priceCents: product.priceCents,
              currency: product.currency,
              coverImageKey: product.coverImageKey,
            }}
          />
        )}
      </div>

      <section className="mt-12">
        <h2 className="text-xl font-semibold">Reviews</h2>

        {purchased && (
          <div className="mt-4">
            <ReviewForm
              productId={product.id}
              existingRating={myReview?.rating}
              existingComment={myReview?.comment}
            />
          </div>
        )}

        <ul className="mt-6 flex flex-col gap-4">
          {product.reviews.length === 0 && (
            <p className="text-sm text-black/60 dark:text-white/60">
              No reviews yet.
            </p>
          )}
          {product.reviews.map((review) => (
            <li
              key={review.id}
              className="rounded-lg border border-black/10 p-4 dark:border-white/10"
            >
              <p className="text-sm font-medium">
                {"★".repeat(review.rating)}
                {"☆".repeat(5 - review.rating)}{" "}
                <span className="font-normal text-black/60 dark:text-white/60">
                  by {review.user.name ?? "Anonymous"}
                </span>
              </p>
              {review.comment && <p className="mt-1 text-sm">{review.comment}</p>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

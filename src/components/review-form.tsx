"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function ReviewForm({
  productId,
  existingRating,
  existingComment,
}: {
  productId: string;
  existingRating?: number;
  existingComment?: string | null;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(existingRating ?? 5);
  const [comment, setComment] = useState(existingComment ?? "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, rating, comment }),
    });

    setLoading(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Something went wrong");
      return;
    }

    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-lg border border-black/10 p-4 dark:border-white/10">
      <p className="text-sm font-medium">
        {existingRating ? "Update your review" : "Leave a review"}
      </p>
      <label className="flex items-center gap-2 text-sm">
        Rating
        <select
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          className="rounded-md border border-black/15 px-2 py-1 dark:border-white/20"
        >
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} star{n !== 1 ? "s" : ""}
            </option>
          ))}
        </select>
      </label>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="What did you think of this resource?"
        rows={3}
        className="rounded-md border border-black/15 px-3 py-2 text-sm dark:border-white/20"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="self-start rounded-md bg-foreground px-4 py-2 text-sm text-background hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Saving…" : existingRating ? "Update review" : "Submit review"}
      </button>
    </form>
  );
}

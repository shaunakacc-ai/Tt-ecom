"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useRef, useState } from "react";
import { useCartStore } from "@/lib/cart-store";
import { useHasMounted } from "@/lib/use-has-mounted";
import { formatPrice } from "@/lib/format";

export default function CartPage() {
  const router = useRouter();
  const { status } = useSession();
  const mounted = useHasMounted();
  const discountInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const items = useCartStore((s) => s.items);
  const removeItem = useCartStore((s) => s.removeItem);
  const discountCode = useCartStore((s) => s.discountCode);
  const setDiscountCode = useCartStore((s) => s.setDiscountCode);

  const subtotal = items.reduce((sum, item) => sum + item.priceCents, 0);

  async function handleCheckout() {
    setError(null);

    if (status !== "authenticated") {
      router.push("/login?callbackUrl=/cart");
      return;
    }

    setLoading(true);
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productIds: items.map((item) => item.productId),
        discountCode: discountCode || undefined,
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      setLoading(false);
      setError(data.error ?? "Something went wrong starting checkout");
      return;
    }

    window.location.href = data.url;
  }

  if (!mounted) return null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-semibold">Your cart</h1>

      {items.length === 0 ? (
        <p className="mt-6 text-black/60 dark:text-white/60">
          Your cart is empty.{" "}
          <Link href="/shop" className="underline">
            Browse the shop
          </Link>
          .
        </p>
      ) : (
        <>
          <ul className="mt-6 flex flex-col gap-3">
            {items.map((item) => (
              <li
                key={item.productId}
                className="flex items-center justify-between rounded-lg border border-black/10 p-4 dark:border-white/10"
              >
                <div>
                  <Link href={`/shop/${item.slug}`} className="font-medium hover:underline">
                    {item.title}
                  </Link>
                  <p className="text-sm text-black/60 dark:text-white/60">
                    {formatPrice(item.priceCents, item.currency)}
                  </p>
                </div>
                <button
                  onClick={() => removeItem(item.productId)}
                  className="text-sm text-red-600 hover:underline"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex items-center gap-2">
            <input
              ref={discountInputRef}
              defaultValue={discountCode ?? ""}
              placeholder="Discount code"
              className="rounded-md border border-black/15 px-3 py-2 text-sm dark:border-white/20"
            />
            <button
              onClick={() =>
                setDiscountCode(
                  discountInputRef.current?.value.trim().toUpperCase() || null,
                )
              }
              className="rounded-md border border-black/15 px-3 py-2 text-sm hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
            >
              Apply
            </button>
            {discountCode && (
              <span className="text-sm text-black/60 dark:text-white/60">
                Code &quot;{discountCode}&quot; will be applied at checkout
              </span>
            )}
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-black/10 pt-4 dark:border-white/10">
            <span className="text-lg font-semibold">Subtotal</span>
            <span className="text-lg font-semibold">
              {formatPrice(subtotal, items[0]?.currency ?? "gbp")}
            </span>
          </div>
          <p className="mt-1 text-xs text-black/50 dark:text-white/50">
            Discounts are applied at checkout.
          </p>

          {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

          <button
            onClick={handleCheckout}
            disabled={loading}
            className="mt-6 w-full rounded-md bg-foreground px-4 py-3 font-medium text-background hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Redirecting to checkout…" : "Checkout"}
          </button>
        </>
      )}
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useCartStore, type CartItem } from "@/lib/cart-store";

export function AddToCartButton({ item }: { item: CartItem }) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const inCart = useCartStore((s) =>
    s.items.some((i) => i.productId === item.productId),
  );

  if (inCart) {
    return (
      <button
        onClick={() => router.push("/cart")}
        className="rounded-md border border-black/15 px-4 py-2 text-sm hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10"
      >
        In cart — view cart
      </button>
    );
  }

  return (
    <button
      onClick={() => addItem(item)}
      className="rounded-md bg-foreground px-4 py-2 text-sm text-background hover:opacity-90"
    >
      Add to cart
    </button>
  );
}

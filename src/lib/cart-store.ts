"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  productId: string;
  slug: string;
  title: string;
  priceCents: number;
  currency: string;
  coverImageKey: string | null;
};

type CartState = {
  items: CartItem[];
  discountCode: string | null;
  addItem: (item: CartItem) => void;
  removeItem: (productId: string) => void;
  setDiscountCode: (code: string | null) => void;
  clear: () => void;
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      discountCode: null,
      addItem: (item) => {
        if (get().items.some((i) => i.productId === item.productId)) return;
        set({ items: [...get().items, item] });
      },
      removeItem: (productId) => {
        set({ items: get().items.filter((i) => i.productId !== productId) });
      },
      setDiscountCode: (code) => set({ discountCode: code }),
      clear: () => set({ items: [], discountCode: null }),
    }),
    { name: "gcse-store-cart" },
  ),
);

"use client";

import { createPersistedStore } from "./persisted-store";
import { track } from "./pixels";
import { countVisit } from "./visits";
import { findBundles, unitsOf, type LookInfo } from "./looks";

export interface CartLine {
  /** The variant id (a size in a given color is one variant). */
  key: string;
  productId: string;
  variantId: string;
  slug: string;
  name: string;
  image: string;
  size: string;
  /** Color name for display (empty when the product has no colors). */
  color?: string;
  /** Display price only — the API recomputes totals at checkout. */
  price: number;
  qty: number;
}

const store = createPersistedStore<CartLine[]>("store.cart.v1", []);
/** Looks the customer added from a "shop the look" sheet (to show the look price and what is missing). */
const lookStore = createPersistedStore<LookInfo[]>("store.cart-looks.v1", []);

export const useCart = store.useStore;
export const useCartLooks = lookStore.useStore;

export const cart = {
  add(line: Omit<CartLine, "key" | "qty">, qty = 1) {
    const key = line.variantId;
    track("AddToCart", [{ id: line.productId, name: line.name, price: line.price, quantity: qty }]);
    countVisit({ type: "cart", productId: line.productId });
    store.set((lines) => {
      const found = lines.find((l) => l.key === key);
      return found
        ? lines.map((l) => (l.key === key ? { ...l, qty: Math.min(l.qty + qty, 10) } : l))
        : [...lines, { ...line, key, qty }];
    });
  },
  setQty(key: string, qty: number) {
    store.set((lines) =>
      qty <= 0 ? lines.filter((l) => l.key !== key) : lines.map((l) => (l.key === key ? { ...l, qty: Math.min(qty, 10) } : l)),
    );
  },
  remove(key: string) {
    store.set((lines) => lines.filter((l) => l.key !== key));
  },
  clear() {
    store.set([]);
    lookStore.set([]);
  },
  /** Remember a look whose pieces were added (its percent applies when every piece is in the cart). */
  rememberLook(look: LookInfo) {
    lookStore.set((list) => [...list.filter((l) => l.id !== look.id), look]);
  },
};

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty, 0);
export const cartSubtotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty * l.price, 0);

/** Complete looks in the cart (display only: the API recomputes it at checkout). */
export const cartBundles = (lines: CartLine[], looks: LookInfo[]) => findBundles(looks, unitsOf(lines));

/** Remembered looks that still have a piece in the cart but are not complete. */
export const incompleteLooks = (lines: CartLine[], looks: LookInfo[]) => {
  const ids = new Set(lines.map((l) => l.productId));
  const done = new Set(cartBundles(lines, looks).map((b) => b.id));
  return looks.filter((l) => !done.has(l.id) && l.percent > 0 && l.productIds.some((id) => ids.has(id)));
};

/**
 * Look bundles, the same rule as store-api's `findBundles` (src/lib/orders.ts): a look gives its percent off
 * when the cart holds every piece of it (any size or color). Biggest percent first, cheapest pieces first,
 * each piece counts for one look only, at least 2 pieces. The cart only SHOWS this; the API applies it.
 */
export interface LookInfo {
  id: string;
  name: string | null;
  percent: number;
  productIds: string[];
}

export interface Bundle {
  id: string;
  name: string | null;
  percent: number;
  sets: number;
  amount: number;
}

export function findBundles(looks: LookInfo[], units: Map<string, number[]>): Bundle[] {
  const pool = new Map([...units].map(([k, v]) => [k, [...v].sort((a, b) => a - b)]));
  const out: Bundle[] = [];
  for (const l of [...looks].sort((a, b) => b.percent - a.percent)) {
    const ids = [...new Set(l.productIds)];
    if (ids.length < 2) continue;
    const sets = Math.min(...ids.map((id) => pool.get(id)?.length ?? 0));
    if (sets <= 0) continue;
    let sum = 0;
    for (const id of ids) sum += pool.get(id)!.splice(0, sets).reduce((n, p) => n + p, 0);
    const amount = Math.floor((sum * l.percent) / 100);
    if (amount > 0) out.push({ id: l.id, name: l.name, percent: l.percent, sets, amount });
  }
  return out;
}

/** Unit prices per product, from cart-like lines. */
export function unitsOf(lines: { productId: string; price: number; qty: number }[]) {
  const units = new Map<string, number[]>();
  for (const l of lines) {
    const list = units.get(l.productId) ?? [];
    for (let i = 0; i < l.qty; i++) list.push(l.price);
    units.set(l.productId, list);
  }
  return units;
}

/** One photo of a look: the main one or a color version, with the color of each piece in it. */
export interface LookPhoto {
  id: string;
  url: string;
  colors: { slug: string; color: string; hex: string | null }[];
}

export const MAIN_PHOTO = "main";

/** The main photo first, then the owner's color versions. */
export function lookPhotos(look: {
  image: { url: string };
  pieceColors?: LookPhoto["colors"];
  versions?: { id: string; image: { url: string }; colors: LookPhoto["colors"] }[];
}): LookPhoto[] {
  return [
    { id: MAIN_PHOTO, url: look.image.url, colors: look.pieceColors ?? [] },
    ...(look.versions ?? []).map((v) => ({ id: v.id, url: v.image.url, colors: v.colors })),
  ];
}

const sameColor = (a: string | null | undefined, b: string | null | undefined) => (a ?? "").toLowerCase() === (b ?? "").toLowerCase();

/**
 * The photo that shows the chosen colors: every piece color the photo names must be the chosen one, and the photo
 * naming the most chosen pieces wins (the current photo on a tie). A photo without colors never matches.
 * null = no photo shows this combination (keep the one on screen).
 */
export function matchPhoto(photos: LookPhoto[], chosen: Record<string, string | null | undefined>, current?: string): LookPhoto | null {
  let best: LookPhoto | null = null;
  let bestScore = 0;
  for (const p of photos) {
    if (!p.colors.length || !p.colors.every((c) => sameColor(chosen[c.slug], c.color))) continue;
    const score = p.colors.length + (p.id === current ? 0.5 : 0);
    if (score > bestScore) {
      best = p;
      bestScore = score;
    }
  }
  return best;
}

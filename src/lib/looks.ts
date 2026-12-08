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

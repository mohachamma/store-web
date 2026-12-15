/**
 * Orders placed (or opened) on this device, so a guest finds them again without an account.
 * Only the order number and the secret token of its page are kept (no name, phone or address), in this browser only.
 */
export type RecentOrder = { n: number; t: string; at: string };

const KEY = "recent_orders";
const MAX = 10;

export function readRecentOrders(): RecentOrder[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    if (!Array.isArray(v)) return [];
    return v.filter((o): o is RecentOrder => !!o && Number.isInteger(o.n) && o.n > 0 && typeof o.t === "string" && /^[0-9a-f-]{36}$/i.test(o.t) && typeof o.at === "string").slice(0, MAX);
  } catch {
    return [];
  }
}

/** Keeps the order first in the list (newest first, one entry per order number). */
export function rememberOrder(n: number, t: string): void {
  try {
    const list = readRecentOrders().filter((o) => o.n !== n);
    const at = readRecentOrders().find((o) => o.n === n)?.at ?? new Date().toISOString();
    localStorage.setItem(KEY, JSON.stringify([{ n, t, at }, ...list].slice(0, MAX)));
  } catch {
    // Private mode or storage blocked: the order page still works, it is just not remembered.
  }
}

export function forgetOrder(n: number): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(readRecentOrders().filter((o) => o.n !== n)));
  } catch {
    // ignore
  }
}

/** Real adapter: calls store-api over HTTPS. Types come from the generated OpenAPI schema. */
import type { Locale } from "@/i18n/routing";
import type { StoreApi } from "./types";

const BASE = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

async function get<R>(path: string, locale: Locale, params: Record<string, string | undefined> = {}, opts: { fresh?: boolean } = {}): Promise<R | null> {
  const url = new URL(`${BASE}${path}`);
  url.searchParams.set("locale", locale);
  for (const [k, v] of Object.entries(params)) if (v) url.searchParams.set(k, v);
  // Answers are kept for an hour (each refresh re-renders pages and calls the API: CPU on the hosting plan). Nothing goes stale
  // for that long: the API tells /api/revalidate to drop the cache (tag "api") the moment the owner saves in the dashboard and
  // whenever stock changes (new order, cancelled / expired / returned order, shop sale, stock received).
  const init: RequestInit = opts.fresh ? { cache: "no-store" } : { next: { revalidate: 3600, tags: ["api"] } };
  // A busy moment on the API (for example while the whole site is being built at once) answers 5xx: ask again a couple of times
  // instead of failing the page or the deployment. Only successful answers are cached, so a failure is never kept.
  let res!: Response;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      res = await fetch(url, init);
      if (res.status < 500) break;
    } catch (e) {
      if (attempt === 2) throw e;
    }
    await new Promise((r) => setTimeout(r, 500 * (attempt + 1) ** 2));
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${res.status} on ${path}`);
  return (await res.json()) as R;
}

async function must<R>(p: Promise<R | null>): Promise<R> {
  const v = await p;
  if (v === null) throw new Error("Unexpected 404 from the API");
  return v;
}

async function send<R>(method: string, path: string, body: unknown, token?: string | null, extra: Record<string, string> = {}): Promise<{ ok: true; value: R } | { ok: false; code: string; message: string }> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  Object.assign(headers, extra);
  const res = await fetch(`${BASE}${path}`, { method, cache: "no-store", headers, body: body === undefined ? undefined : JSON.stringify(body) });
  if (res.ok) return { ok: true, value: (await res.json()) as R };
  const err = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
  return { ok: false, code: err?.error?.code ?? `http_${res.status}`, message: err?.error?.message ?? "Request failed" };
}

/**
 * The visitor's address, for the API's one-way "same connection" fingerprint (never stored as an address; erased after 90 days).
 * The API only believes it when we prove who we are with the shared secret STOREFRONT_SECRET (server-side only, same value as in store-api).
 */
const forwardClient = (client?: { ip?: string | null; ua?: string | null }): Record<string, string> => {
  const secret = process.env.STOREFRONT_SECRET;
  if (!secret || !(client?.ip || client?.ua)) return {};
  return { "x-storefront-secret": secret, ...(client.ip ? { "x-client-ip": client.ip } : {}), ...(client.ua ? { "x-client-ua": client.ua.slice(0, 400) } : {}) };
};

/**
 * The visitor's address for the API's abuse limits (sign-in, sign-up, password reset, newsletter, reviews…),
 * read from the request this server action is answering. Empty outside a request or without STOREFRONT_SECRET.
 */
async function visitor(): Promise<Record<string, string>> {
  try {
    const { headers } = await import("next/headers");
    const h = await headers();
    const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    return forwardClient({ ip });
  } catch {
    return {};
  }
}

const post = async <R>(path: string, body: unknown, token?: string | null, extra?: Record<string, string>) => send<R>("POST", path, body, token, { ...(await visitor()), ...extra });

/** Signed-in GET: always fresh; null when the token is not (or no longer) valid. */
async function getAuthed<R>(path: string, token: string, params: Record<string, string> = {}): Promise<R | null> {
  const url = new URL(`${BASE}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, { cache: "no-store", headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`API ${res.status} on ${path}`);
  return (await res.json()) as R;
}

const num = (n?: number) => (n === undefined ? undefined : String(n));
/** Query-string parameters for the list / filters endpoints (sort and paging only apply to the list). */
function listParams(q: import("./types").ProductQuery, paged: boolean): Record<string, string | undefined> {
  const p: Record<string, string | undefined> = { q: q.q, category: q.category, brand: q.brand, audience: q.audience, size: q.size, color: q.color, minPrice: num(q.minPrice), maxPrice: num(q.maxPrice) };
  // A search without a chosen order (newest is the default) lets the API put the closest matches first.
  if (paged) Object.assign(p, { sort: q.q && q.sort === "newest" ? undefined : q.sort, limit: num(q.limit), offset: num(q.offset) });
  return p;
}

type Ret<K extends keyof StoreApi> = Awaited<ReturnType<StoreApi[K]>>;

export const realApi: StoreApi = {
  getHome: (locale) => must(get<Ret<"getHome">>("/catalog/home", locale)),
  getCollection: (slug, locale) => get<Ret<"getCollection">>(`/catalog/collections/${encodeURIComponent(slug)}`, locale),
  getProduct: (slug, locale) => get<Ret<"getProduct">>(`/catalog/products/${encodeURIComponent(slug)}`, locale),
  getLook: (id, locale) => get<Ret<"getLook">>(`/catalog/looks/${encodeURIComponent(id)}`, locale),
  getSizeGuide: (id, locale) => get<Ret<"getSizeGuide">>(`/catalog/size-guides/${encodeURIComponent(id)}`, locale),
  listProducts: (query, locale) => must(get<Ret<"listProducts">>("/catalog/products", locale, listParams(query, true))),
  getFilters: (query, locale) => must(get<Ret<"getFilters">>("/catalog/filters", locale, listParams(query, false))),
  getBrandPage: (slug, locale) => get<Ret<"getBrandPage">>(`/catalog/brands/${encodeURIComponent(slug)}`, locale),
  getRelated: (slug, locale) => must(get<Ret<"getRelated">>(`/catalog/products/${encodeURIComponent(slug)}/related`, locale)),
  getSale: (locale) => must(get<Ret<"getSale">>("/catalog/sale", locale)),
  getSite: (locale) => must(get<Ret<"getSite">>("/catalog/site", locale)),
  getWilayas: (locale) => must(get<Ret<"getWilayas">>("/shipping/wilayas", locale)),
  getCommunes: (code, locale) => must(get<Ret<"getCommunes">>(`/shipping/wilayas/${code}/communes`, locale)),
  getShippingRules: async () => (await get<Ret<"getShippingRules">>("/shipping/rules", "ar")) ?? { freeShippingOver: null },
  getPaymentMethods: async () => (await get<Ret<"getPaymentMethods">>("/payments/methods", "ar")) ?? { cod: true, card: false },
  quote: (input) => post("/orders/quote", input),
  createOrder: (body, token, client, attemptKey) => post("/orders", body, token, { ...forwardClient(client), ...(attemptKey ? { "idempotency-key": attemptKey } : {}) }),
  // An order page must always show the current status: never cached.
  lookupOrder: (orderNumber, phone) => post("/orders/lookup", { orderNumber, phone }),
  getOrder: (n, token, locale) => get<Ret<"getOrder">>(`/orders/${n}`, locale, { token }, { fresh: true }),
  getCollections: (locale) => must(get<Ret<"getCollections">>("/catalog/collections", locale)),
  getMenPage: (locale) => must(get<Ret<"getMenPage">>("/catalog/men", locale)),
  getKidsPage: (locale) => must(get<Ret<"getKidsPage">>("/catalog/kids", locale)),
  getCategoryTree: (audience, locale) => must(get<Ret<"getCategoryTree">>("/catalog/category-tree", locale, { audience })),
  getWomenPage: (locale) => must(get<Ret<"getWomenPage">>("/catalog/women", locale)),
  getPages: (locale) => must(get<Ret<"getPages">>("/catalog/pages", locale)),
  getPage: (slug, locale) => get<Ret<"getPage">>(`/catalog/pages/${encodeURIComponent(slug)}`, locale),
  getStoreInfo: (locale) => must(get<Ret<"getStoreInfo">>("/catalog/store-info", locale)),
  subscribeNewsletter: (email) => post("/newsletter", { email }),
  requestStockAlert: (input) => post("/stock-alerts", input),
  getReviews: (slug, q, locale) =>
    get<Ret<"getReviews">>(`/catalog/products/${encodeURIComponent(slug)}/reviews`, locale, {
      sort: q.sort, photos: q.photos ? "true" : undefined, rating: q.rating ? String(q.rating) : undefined, limit: String(q.limit ?? 6), offset: q.offset ? String(q.offset) : undefined,
    }),
  submitReview: async (orderNumber, token, form) => {
    const res = await fetch(`${BASE}/orders/${orderNumber}/reviews?token=${encodeURIComponent(token)}`, { method: "POST", cache: "no-store", body: form, headers: await visitor() });
    if (res.ok) return { ok: true, value: (await res.json()) as { status: "pending" | "published" } };
    const err = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
    return { ok: false, code: err?.error?.code ?? `http_${res.status}`, message: err?.error?.message ?? "Request failed" };
  },
  login: (email, password) => post("/auth/login", { email, password }),
  register: (input) => post("/auth/register", input),
  confirmSession: (accessToken) => post("/auth/session", { accessToken }),
  forgotPassword: (email, locale) => post("/auth/forgot-password", { email, locale, app: "store" }),
  resetPassword: (accessToken, password) => post("/auth/reset-password", { accessToken, password }),
  getMe: (token) => getAuthed<Ret<"getMe">>("/me", token) as Promise<Ret<"getMe">>,
  updateMe: async (token, input) => send("PUT", "/me", input, token),
  getMyOrders: (token) => getAuthed<Ret<"getMyOrders">>("/me/orders", token) as Promise<Ret<"getMyOrders">>,
  getMyFavorites: (token, locale) => getAuthed<Ret<"getMyFavorites">>("/me/favorites", token, { locale }) as Promise<Ret<"getMyFavorites">>,
  mergeFavorites: async (token, productIds, locale) => {
    const r = await send<Ret<"mergeFavorites">>("POST", `/me/favorites/merge?locale=${locale}`, { productIds }, token);
    return r.ok ? r.value : null;
  },
  setFavorite: async (token, productId, on) => void (await send(on ? "PUT" : "DELETE", `/me/favorites/${productId}`, undefined, token)),
};

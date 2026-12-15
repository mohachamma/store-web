/**
 * API types come from store-api's OpenAPI document (`npm run gen:api` → ./schema.d.ts).
 * Never hand-write API shapes here: re-export the generated ones under friendly names.
 */
import type { Locale } from "@/i18n/routing";
import type { components } from "./schema";

type S = components["schemas"];

export type Image = S["Image"];
export type Category = S["CategoryRef"];
export type Variant = S["Variant"];
export type ProductSummary = S["ProductSummary"];
export type Product = S["Product"];
export type OrderLookup = S["OrderLookup"];
export type SizeGuide = NonNullable<S["SizeGuide"]>;
export type SiteTracking = S["Site"]["tracking"];
export type Look = S["Look"];
export type LookDetail = S["LookDetail"];
export type LookItem = LookDetail["items"][number];
export type LookBundle = S["LookBundle"];
export type CategoryRow = S["CategoryRow"];
export type Brand = S["Brand"];
export type BrandsStrip = S["BrandsStrip"];
export type Offer = S["Offer"];
export type Hero = S["Hero"];
export type HomeContent = S["Home"];
export type CollectionPage = S["Collection"];
export type SalePage = S["Sale"];
export type SiteSettings = S["Site"];
export type BrandPage = S["BrandPage"];
export type Wilaya = S["Wilaya"];
export type Commune = S["Commune"];
export type ShippingRules = S["ShippingRules"];
export type PaymentMethods = S["PaymentMethods"];
export type LoginResult = S["LoginResult"];
export type RegisterResult = S["RegisterResult"];
export type MeProfile = S["MeProfile"];
export type WhyUs = S["WhyUs"];
export type CategoryCard = S["CategoryCard"];
export type NewsletterBlock = S["NewsletterBlock"];
export type FavoriteList = S["FavoriteList"];
export type MyOrder = S["MyOrder"];
export type WomenPage = S["WomenPage"];
export type MenPage = S["MenPage"];
export type KidsPage = S["KidsPage"];
export type CategoryNode = S["CategoryNode"];
/** A storefront department (Kids is split into boys and girls). */
export type Department = "women" | "men" | "kids" | "boys" | "girls";
export type CollectionLink = S["CollectionLinks"][number];
export type PageLink = S["PageLinks"][number];
export type InfoPage = S["InfoPage"];
export type StoreInfo = S["StoreInfo"];
export type CatalogFilters = S["CatalogFilters"];
export type OrderQuote = S["OrderQuote"];
export type OrderCreated = S["OrderCreated"];
export type OrderView = S["OrderView"];
export type CreateOrderBody = S["CreateOrderBody"];

/** What the cart sends: only variant ids and quantities — the server prices everything. */
export type QuoteInput = Pick<CreateOrderBody, "items" | "wilayaCode" | "deliveryType" | "discountCode"> & { locale?: Locale };

/** API refusals (out of stock, invalid code, …) are results, not exceptions, so the UI can explain them. */
export type Review = components["schemas"]["Review"];
export type ReviewList = components["schemas"]["ReviewList"];
export type ReviewQuery = { sort?: "recent" | "best" | "worst"; photos?: boolean; rating?: number; limit?: number; offset?: number };

export type Result<T> = { ok: true; value: T } | { ok: false; code: string; message: string };

export type SortKey = "newest" | "price_asc" | "price_desc" | "discount";

export interface ProductQuery {
  q?: string;
  category?: string;
  /** Brand slug: only this brand's products. */
  brand?: string;
  /** Department: women / men (unisex included), kids (boys + girls), boys or girls (kids items included). */
  audience?: Department;
  size?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: SortKey;
  limit?: number;
  offset?: number;
}

/** What the storefront needs from the data layer. Implemented by `mock.ts` and `real.ts` with identical signatures. */
export interface StoreApi {
  getHome(locale: Locale): Promise<HomeContent>;
  getCollection(slug: string, locale: Locale): Promise<CollectionPage | null>;
  getProduct(slug: string, locale: Locale): Promise<Product | null>;
  /** A look with its pieces (sizes, colors, stock) for the "shop the look" sheet; null when unknown or hidden. */
  getLook(id: string, locale: Locale): Promise<LookDetail | null>;
  /** A size guide (labels in the visitor's language); null when unknown. */
  getSizeGuide(id: string, locale: Locale): Promise<SizeGuide | null>;
  listProducts(query: ProductQuery, locale: Locale): Promise<ProductSummary[]>;
  /** Filter options for a search + how many products match (sort / paging are ignored). */
  getFilters(query: ProductQuery, locale: Locale): Promise<CatalogFilters>;
  getRelated(slug: string, locale: Locale): Promise<ProductSummary[]>;
  /** A brand and how many products it has; null when unknown or hidden. */
  getBrandPage(slug: string, locale: Locale): Promise<BrandPage | null>;
  getSale(locale: Locale): Promise<SalePage>;
  getSite(locale: Locale): Promise<SiteSettings>;
  getWilayas(locale: Locale): Promise<Wilaya[]>;
  getCommunes(wilayaCode: number, locale: Locale): Promise<Commune[]>;
  getShippingRules(): Promise<ShippingRules>;
  getPaymentMethods(): Promise<PaymentMethods>;
  quote(input: QuoteInput): Promise<Result<OrderQuote>>;
  /** `token`: the signed-in customer's access token, so the order shows up in their history. */
  /** `client.ip`: the visitor's address as seen by the storefront's server (forwarded to the API only when STOREFRONT_SECRET is set). */
  /** `attemptKey`: one value per checkout attempt; sending it again returns the same order instead of a second one. */
  createOrder(body: CreateOrderBody, token?: string | null, client?: { ip?: string | null; ua?: string | null }, attemptKey?: string): Promise<Result<OrderCreated>>;
  getOrder(orderNumber: number, token: string, locale: Locale): Promise<OrderView | null>;
  /** "Track my order": order number + the phone used at checkout → the order page's secret token (404 `order_not_found`). */
  lookupOrder(orderNumber: number, phone: string): Promise<Result<OrderLookup>>;
  // Customer accounts (the token is the access token kept in the httpOnly cookie).
  login(email: string, password: string): Promise<Result<LoginResult>>;
  /** `locale`: language of the page the confirmation email opens (/{locale}/account/confirmed). */
  register(input: { email: string; password: string; name?: string; locale?: Locale }): Promise<Result<RegisterResult>>;
  /** Turns the session from the sign-up confirmation link into a sign-in. */
  confirmSession(accessToken: string): Promise<Result<LoginResult>>;
  /** Emails a reset link to /{locale}/account/reset (same answer for unknown emails). */
  forgotPassword(email: string, locale: Locale): Promise<Result<{ ok: true }>>;
  /** New password with the recovery session from the link; returns the account's email to sign in with. */
  resetPassword(accessToken: string, password: string): Promise<Result<{ ok: true; email: string }>>;
  getCollections(locale: Locale): Promise<CollectionLink[]>;
  getWomenPage(locale: Locale): Promise<WomenPage>;
  getMenPage(locale: Locale): Promise<MenPage>;
  getKidsPage(locale: Locale): Promise<KidsPage>;
  /** Category tree of a department (tree order; only categories with products there). */
  getCategoryTree(audience: Department | undefined, locale: Locale): Promise<CategoryNode[]>;
  getPages(locale: Locale): Promise<PageLink[]>;
  getPage(slug: string, locale: Locale): Promise<InfoPage | null>;
  getStoreInfo(locale: Locale): Promise<StoreInfo>;
  subscribeNewsletter(email: string): Promise<Result<{ ok: true }>>;
  /** "Tell me when it is back": a WhatsApp number for a sold-out size (409 `in_stock` when it can be ordered now). */
  /** Published reviews of a product + star summary (null for an unknown product). */
  getReviews(slug: string, query: ReviewQuery, locale: Locale): Promise<ReviewList | null>;
  /** A review of one piece of a delivered order (multipart: orderItemId, rating, name, body, locale, photos[]). */
  submitReview(orderNumber: number, token: string, form: FormData): Promise<Result<{ status: "pending" | "published" }>>;
  requestStockAlert(input: { variantId: string; phone: string; locale: Locale }): Promise<Result<{ ok: true }>>;
  getMe(token: string): Promise<MeProfile | null>;
  updateMe(token: string, input: { name: string | null; phone: string | null }): Promise<Result<MeProfile>>;
  getMyOrders(token: string): Promise<MyOrder[] | null>;
  getMyFavorites(token: string, locale: Locale): Promise<FavoriteList | null>;
  mergeFavorites(token: string, productIds: string[], locale: Locale): Promise<FavoriteList | null>;
  setFavorite(token: string, productId: string, on: boolean): Promise<void>;
}

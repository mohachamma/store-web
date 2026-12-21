# store-web — Customer storefront of the clothing store

Online clothing store for the Algerian market. The system is split into **three independent repositories**, all in **TypeScript**:

| Repo | Role |
|---|---|
| `store-api` | Server: database, business rules, payments, delivery company |
| `store-web` (this one) | Customer storefront (Next.js) |
| `store-admin` | Admin dashboard (Next.js) |

The owner speaks Arabic — reply to him in Arabic. Code, comments and commit messages in English.

## How the repos are connected
- This app **never touches the database**. It talks only to `store-api` over HTTPS (`NEXT_PUBLIC_API_URL`).
- API types are **generated** from the API's `/openapi.json` (`npm run gen:api`, using `openapi-typescript`). Never hand-write API types.
- **While `store-api` is not ready**, build against a typed mock adapter (`src/lib/api/mock.ts`, same function signatures, sample data) and switch with an env flag (`NEXT_PUBLIC_USE_MOCK=true`). Swap to the real API when the API repo publishes its endpoints.
- Customer login uses Supabase Auth through the API; keep the token in a secure cookie.

## Stack
- **Next.js** (App Router, TypeScript strict), **Tailwind CSS** with logical properties (`ms-`, `me-`, `ps-`, `pe-`) so RTL and LTR both work.
- **next-intl**: `ar` (default, RTL), `fr`, `en`. Routes `/[locale]/...`. No hard-coded UI strings — everything in `messages/{ar,fr,en}.json`.
- Currency **DZD (دج)**, formatted per locale.
- Deploy on **Vercel**, auto-deploy from GitHub `main`. GitHub Actions only checks pull requests (CI), it does not deploy.

## Design direction (see `docs/design/`)
- `ref-nostra-home.png` — **main reference** for the desktop home page: thin announcement bar, clean header (logo, nav, search, cart, account), full-width hero slider with one CTA, brands row, "why us" 4-feature row, curated category cards (Men / Women / Casual / Best seller), featured products carousel with quick add-to-cart, limited-offer banner, newsletter, footer.
- `ref-mobile-home.jpg`, `ref-mobile-product.jpg` — **mobile reference** (app-like): horizontal scrolling rows per category, bottom tab bar on mobile (Home, Favorites, Cart with badge, Account), product page with large gallery + vertical dots, bottom sheet with name, price, black pill "Add to cart", round size chips (XS–XL), description.
- `ref-shop-home.png` — secondary: filter tabs, "New" / "-50%" badges, color swatches.
- Style: modern, minimal, lots of white space, neutral greys + black, rounded corners, large product photos on light grey. **Mobile-first.**
- Brand is a placeholder: temporary name **"Store"** and a text logo. Keep name, logo and colors in ONE place (`src/config/brand.ts` + CSS variables). Default palette: black `#111111`, white, light greys.

## Features
- Home (sections above), category / collection pages with filters (category, size, color, price) and sort.
- Product page: gallery, sizes, colors, stock per variant, description, related products.
- Search, favorites, persisted cart, language switcher (ar/fr/en).
- Checkout: name, phone, **wilaya (58) + commune**, address, delivery type (home / desk), shipping fee per wilaya from the API.
- Payment: **cash on delivery** (default) and **CIB / Edahabia via Chargily** (redirect to the checkout URL the API returns, then a result page). No Stripe.
- Optional customer account: order history and order status.
- **Legal pages** (write first versions yourself in ar / fr / en): terms, privacy policy (Algerian law 18-07; say honestly that name/phone/address are sent to the delivery company and removed from our DB after confirmation), returns & exchange, shipping & delivery, cash-on-delivery terms, contact. Start each with: "Draft — have it reviewed by a lawyer before launch." Link them from footer and checkout.
- Sample products with placeholder images until the owner gives real content.
- SEO: metadata per locale, `hreflang`, sitemap, Open Graph.

## Build order (commit after each phase)
1. Setup: Next.js + Tailwind + next-intl (RTL), brand config, layout, header, footer, mobile tab bar, mock API adapter, `gen:api` script.
2. Home page (all sections) and shared product card.
3. Category/collection page with filters + product page.
4. Cart, favorites, search.
5. Checkout + cash on delivery + order confirmation page (connect to the real API when ready).
6. Chargily payment flow, customer account.
7. Legal pages, SEO, performance, accessibility, empty/error states.

## Things the owner must do himself (ask step by step)
- Connect this repo to **Vercel** once and set `NEXT_PUBLIC_API_URL`.
- Provide real brand name, logo, products and photos.

## Everything editable (owner's rule)
Any content shown in the storefront must be editable from the dashboard. For every new storefront element: add the field/endpoint in `store-api` (write it under `## Needs from API`), read it from the API here (never hard-code editable text, images, lists or numbers), and make sure `store-admin` gets a screen for it. Static UI chrome (buttons, labels like "Add to cart") stays in `messages/*.json`.

## Rules
- Run `npm run build` and `npm run lint` before every push; fix all errors.
- Small, clear commits on `main` unless the owner asks for branches.
- Keep `## Progress` up to date. If the API is missing something the storefront needs, write it under `## Needs from API` so the owner can pass it to the `store-api` session.

## Progress
- [x] Phase 1 — setup: Next.js 16 + Tailwind 4 + next-intl (ar RTL / fr / en, `src/proxy.ts`), brand config, header, footer, announcement bar, mobile tab bar, mock API adapter (`src/lib/api`), `gen:api` script
- [x] Mobile UI from the owner's reference video (see `docs/design/README.md`): home (hero card, looks + category rows), collection page, product page (vertical gallery, size chips, add-to-cart overlay), cart, favorites, search — on mock data
- [x] Brands strip (auto-scrolling marquee, pause on hover, RTL-aware, reduced-motion safe) and offer banners (dark/light, countdown) on the home page; `/sale` page; "Sale" link in the header; announcement bar text now comes from the API — all driven by data from the dashboard (mock for now)
- [x] **Connected to the real API** (2026-11-26): types are generated (`npm run gen:api` → `src/lib/api/schema.d.ts`, re-exported in `src/lib/api/types.ts`); `real.ts` implements the same `StoreApi` as `mock.ts`. Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_USE_MOCK=false` to use it (leave unset to stay on mock data). Pages revalidate every 60 s. Local full stack: `npm run dev:local` in store-api.
- [x] Checkout + cash on delivery (2026-11-26): `/checkout` (name, phone, wilaya + commune, address, home/desk, promo code, server-priced summary), `/order/{number}?t=token` confirmation page (no personal data). Only variant ids and quantities are sent; the API computes every price. Card payment (Chargily) comes later.
- [x] Card payment (2026-11-28): checkout offers CIB / Edahabia when `GET /payments/methods` says `card: true`; the API returns `checkoutUrl` and the customer is redirected to Chargily, then back to `/order/{number}?t=…` which shows the payment status (paid / waiting / failed). Cash on delivery unchanged.
- [x] Customer accounts (2026-11-29): `/account` (sign in / register, profile, order history), session in an httpOnly cookie (`src/lib/session.ts`), favorites copied to the account on sign-in and synced from it on the favorites page, checkout pre-filled and the order linked to the account when signed in. Guests unchanged.
- [x] Home sections (2026-11-29): category cards, "why us" and newsletter on the home page, all from `GET /catalog/home` (`categoryCards`, `whyUs`, `newsletter`) and edited in the dashboard; sign-up via `POST /newsletter`.
- [x] Shop page filters (2026-11-29): `/search` is the shop — category chips, filter panel (size, color, price range), sort, active-filter chips, paging (24 per page); state in the URL, options from `GET /catalog/filters`. Collection pages stay curated (no filters).
- [x] Legal pages + contact (2026-11-30): `/legal/{terms,privacy,returns,shipping,cod}` and `/contact`, text from `GET /catalog/pages/{slug}` / `GET /catalog/store-info` (edited in the dashboard), draft notice while `isDraft`, footer links from `GET /catalog/pages`, consent line with links at checkout. `RichText` renders `## heading`, `- item`, `**bold**` safely.
- [x] Women's page (2026-12-01): `/women` (cover + title from `GET /catalog/women`, products from `GET /catalog/products?audience=women`, same filters via shared `ShopView`), desktop menu link with the dashboard's title (hidden while disabled), home card links to it.
- [x] Side menu (2026-12-01): hamburger on every page header opening a translucent glass drawer from the reading-start side (`MenuDrawer`): home, women, men, shop, sale, categories (names only, `GET /catalog/filters`), collections (`GET /catalog/collections`), contact, language switcher. Favorites/cart/account live in the tab bar and the legal pages in the footer, so they are not repeated. All lists come from the API.
- [x] Floating glass tab bar (2026-12-04): `MobileTabBar` is a pill with icon + label per tab (Home, Cart, Favorites, Account) like the owner's reference; `--tabbar-h` (76px) = pill + gap, and the side menu ends exactly at the top of the pill (no gap).
- [x] Menu glass (2026-12-04): the side menu is a full-page sheet of evenly frosted glass (white 45% + blur, `.menu-glass`) with the wordmark and a close button, so the page shows through softly, frozen page behind, ending at the top of the tab bar.
- [x] Men's page (2026-12-02): `/men` like `/women` via the shared `AudiencePage` (`GET /catalog/men`, `audience=men`), linked from the side menu, the desktop nav (when enabled) and the home card.
- [x] SEO + accessibility (2026-12-03): `pageMetadata()` / `alternatesFor()` in `src/config/site.ts` (title, description, canonical, hreflang, Open Graph, Twitter) on every public page; Product / BreadcrumbList / Organization / WebSite JSON-LD (`JsonLd`); `sitemap.ts` (live catalog, hourly) and `robots.ts`; noindex on private pages; one h1 per page. Set `NEXT_PUBLIC_SITE_URL` when the domain is connected. Home title/description come from `GET /catalog/store-info` (`siteTitle`, `siteDescription`).
- [x] Color swatches (2026-12-05): round color dots on product cards (`ColorDots`) and in the filter panel; product page (`ProductView`) with round swatches — tapping a color swaps the gallery to that color's photos and the sizes to that color's variants (`imagesForColor`); cart lines are keyed by variant and show the color; known color names are translated (`messages colors`, `colorLabel`). Data: `ProductSummary.colors`, `Variant.colorHex`, `images[].color`, `GET /catalog/filters` → `colorSwatches`.
- [x] Order tracking + WhatsApp confirmation (2026-11-28): the order page shows a progress timeline (received → confirmed → on its way → delivered) that refreshes by itself every minute, the delivery company's own status text, and — while the order is pending and the store has a WhatsApp number — a green "Confirm my order on WhatsApp" button (ready text, from `OrderView.whatsappConfirmUrl`). The parcel status follows the delivery company automatically (API 0.18.0). When the owner saved the company's tracking link, a "Track the parcel on the carrier's site" button opens the company's page with the parcel code (`OrderView.carrierTrackingUrl`, API 0.18.1).
- [x] Ad attribution (2026-11-28): `AttributionCapture` keeps the ad tags of the link the visitor arrived with (`utm_source/medium/campaign/content`, or `fbclid` / `ttclid` / `gclid` as fallback) in this browser for 30 days (`src/lib/attribution.ts`, a visit without tags never erases them) and checkout sends them as `attribution` with the order, so the dashboard knows which ad each order came from (API 0.19.0). The privacy policy should mention it.
- [x] Visitor address forwarding (2026-11-28): the checkout server action sends the visitor's IP (`x-real-ip` / `x-forwarded-for`) with the order, together with the shared secret `STOREFRONT_SECRET` (server-side env, same value as in store-api), so the API can keep a one-way "same connection" fingerprint (erased after 90 days). Nothing is sent when the secret is not set. The privacy policy should say so (API 0.21.0).

- [x] Instant refresh (2026-12-02): API fetches carry the cache tag `api`; `POST /api/revalidate` (header `x-storefront-secret` = `STOREFRONT_SECRET`, same value as in store-api) drops the cache the moment the owner saves in the dashboard (API 0.22.0). Pages still expire by themselves after 60 s.

- [x] Store name + logo (2026-12-02): `GET /catalog/site` → `brand {name, logoUrl}` (edited in the dashboard, API 0.23.0). `BrandProvider` (layout) feeds the header `Wordmark` (logo image, or the name as text), the footer, page titles (`getStoreBrand`) and Open Graph / JSON-LD names. `src/config/brand.ts` is only the fallback. App icon (2026-12-02): `brand.iconUrl` → `/brand-icon/{32,180,192,512}` (PNG made with `sharp` from the owner's upload) for the browser tab, iPhone home screen and the web manifest (`src/app/manifest.ts`); none uploaded = the default icon.

- [x] Brand pages (2026-12-04): `/brands/{slug}` (logo + name from `GET /catalog/brands/{slug}`, its products from `GET /catalog/products?brand=slug` via `ShopView`), each logo of the home strip opens it (unless the brand has its own link), the product card and page show the brand name (page: link), Product JSON-LD `brand`, brand pages in the sitemap (API 0.24.0).

- [x] Footer legal notice (2026-12-04): `GET /catalog/site` → `disclaimer` (edited in the dashboard, API 0.25.0) is shown under the copyright line in the footer, so on every page.
- [x] Brands strip stutter fix (2026-12-04): logos sit in fixed-size boxes and load eagerly, and the moving track has its own GPU layer, so the strip's width never changes while logos load (that change made the loop jump now and then).
- [x] Photo per color on cards (2026-12-06): tapping a color dot on a product card (home, shop, collections, sale, favorites) swaps the card photo to the first photo the owner linked to that color (`ProductSummary.colors[].image`, API 0.28.0) and the card then opens the product page on that color (`?color=`, read by `ProductView` after hydration). Dots are buttons only when the product has 2+ colors with a linked photo.

- [x] Departments + breadcrumbs (2026-12-07): `/men`, `/women`, `/kids` (+ `/kids/boys`, `/kids/girls`) and their category pages `/men/vestes/doudounes`, `/kids/boys/chaussures/…` (`DepartmentPage`, catch-all `[...path]` routes; wrong chains redirect to the right address, old `?category=` links too). Each shows a breadcrumb (`Breadcrumbs`: Accueil › Homme › Vestes › Doudounes, BreadcrumbList JSON-LD, RTL-aware) and chips for its sub-categories (from `GET /catalog/category-tree?audience=`); the product page shows the same breadcrumb from `Product.audience` + `categoryPath` (unisex items: categories open the shop). Kids link in the header and side menu (title from `GET /catalog/kids`); department category pages in the sitemap (API 0.31.0). `src/lib/departments.ts` holds the paths.
- [x] Shop the look + look price (2026-12-08): tapping a look (home, collections) opens `LookSheet` (bottom sheet on phones, dialog on desktop) with every piece from `GET /catalog/looks/{id}`: tick/untick each piece, color dots (the color worn in the photo is pre-selected), size chips (sold-out struck), "Add the whole look" / "Add N pieces". When every piece is chosen the owner's percent shows as the look price ("You save …"); one piece left out = normal prices. The cart remembers the looks (`useCartLooks`, `src/lib/looks.ts` = same rule as the API) and shows the look discount, or "add every piece of … to get X%"; checkout shows the API's `looks` lines and a note when a promo code was set aside (never combined; the bigger wins). Look cards show the name and a "-X%" badge (API 0.32.0).
- [x] Look stage (2026-12-09): the home looks are a lookbook stage (`LookStage`): models stand side by side on one light-grey floor, the chosen one in front and full size, the others behind, smaller and faded; swipe or tap a model to bring it forward, tap the front one (or "Shop the look") to open `LookSheet`. Photos blend into the floor (`mix-blend-multiply` + soft side edges), so they look best on the #EDEDED background or as transparent PNGs. Collection pages keep the look cards.
- [x] Look stage motion (2026-12-09): the stage is painted every frame of a swipe (`paint` in `LookStage`): each model's scale, opacity, saturation, a light depth-of-field blur and depth (z-index) come from its exact fractional distance to the middle (smoothstep), so the front model hands over gradually instead of jumping; arrows / tap on a side model glide there with an ease-in-out animation (snap paused during the glide); the name + offer under the stage rise in softly (`look-caption`).
- [x] Look color versions (2026-12-10): when the owner added other photos of the same model in other colors (API 0.33.0 `Look.versions` / `pieceColors`), round swatches under the front model of the stage (each split into the colors of its pieces) crossfade the model to that photo; `LookSheet` starts from the colors of the photo on screen and, when the customer picks colors that one photo shows, swaps its (bigger) header model to it and tells the stage (`matchPhoto` / `lookPhotos` in `src/lib/looks.ts`); no matching photo = the picture stays, only the cart color changes.
- [x] Size guide + ad pixels (2026-12-10): product page "Size guide" link next to the sizes (and on each piece of `LookSheet`, loaded on open with `sizeGuideAction`) opens `SizeGuide` (bottom sheet / dialog): measurement table (cm ⇄ inches for length columns, suggested and chosen rows highlighted), "Find my size" (height + weight + fitted / regular / loose → `recommend()` in `src/lib/size-guide.ts`, remembered in this browser only, "Choose size M" selects it; sold out in this color / outside the chart are said plainly) and "How to measure" (diagram + text). Data: `Product.sizeGuide`, `LookDetail.items[].sizeGuideId`, `GET /catalog/size-guides/{id}`. Pixels: `AdPixels` (layout) loads the owner's Meta / TikTok pixels from `GET /catalog/site` → `tracking` only after "Accept" on the cookie bar when consent is required (cookie `ad_consent`, 180 days), PageView on every page change; `src/lib/pixels.ts` sends ViewContent (product page), AddToCart (`cart.add`), InitiateCheckout (checkout) and, when the owner counts purchases at "placed", Purchase / CompletePayment with event id `purchase-<orderNumber>` (the API sends the same event from the server, so it is counted once). Checkout sends `adMatch` (consent, `_fbp`, `_fbc` or the kept `fbclid`, `_ttp`, kept `ttclid`, page URL) and the server action forwards `x-client-ua` with `STOREFRONT_SECRET` (API 0.34.0). The privacy policy should mention the ad cookies.

- [x] Notify me when back (2026-12-10): sold-out size chips stay tappable (struck through); choosing one turns the main button into "Notify me" and opens `NotifyMe` (bottom sheet / dialog: WhatsApp number, remembered in this browser, `stockAlertAction` → `POST /stock-alerts`); a single-size item that ran out is chosen by itself. The owner sends one WhatsApp message from the dashboard when the size is back; the number is then erased (API 0.35.0). The privacy policy should mention it.

- [x] Free-delivery bar (2026-12-10): `FreeShippingBar` ("X DA more for free delivery" + a line that fills up, "🎉 free delivery" once reached) in the cart summary, at the top of the checkout summary and in the "added to cart" popup of the product page. Threshold = `GET /shipping/rules` → `freeShippingOver` (set by the owner in Settings → Shipping), same rule as the API (subtotal before discounts); hidden when no threshold. No API change.

- [x] Verified reviews (2026-12-10): stars + count under the price on product cards (`Stars`, `ProductSummary.rating`) and next to the price on the product page (jumps to `#reviews`); `ProductReviews` section on the product page (average, star bars that filter, "with photos", sort, load more via `reviewsAction`, photo lightbox, verified badge, store reply) and `aggregateRating` + latest reviews in the Product JSON-LD; the order page of a delivered order has a "Rate" button per item (`ReviewForm`: stars, display name, text, ≤3 photos shrunk to WebP in the browser, `submitReviewAction`) and shows the review status afterwards (API 0.36.0). Server-action body limit 4 MB. The privacy policy (API text) says reviews, display name and photos are public.

- [x] Forgot / reset password (2026-12-12): "Forgot your password?" under the sign-in password (`AuthForms` mode `forgot`, `forgotPasswordAction` → `POST /auth/forgot-password`, same answer for unknown emails); `/[locale]/account/reset` (`ResetPasswordForm`) reads `#access_token…&type=recovery` from the emailed link, clears it from the address bar, saves the new password (`resetPasswordAction` → `POST /auth/reset-password`) and signs in. Every POST to the API now forwards the visitor's IP with `STOREFRONT_SECRET` (`visitor()` in `src/lib/api/real.ts`) for the API's attempt limits; `rate_limited` / `invalid_link` messages (API 0.38.0).

- [x] Sign-up confirmation link (2026-12-12): the "confirm your email" message now opens `/[locale]/account/confirmed` (`ConfirmEmail`) instead of the home page: it reads the new session after "#", clears it from the address bar, signs the customer in (`confirmEmailAction` → `POST /auth/session`), copies the guest's favorites and opens the account; an expired / used link shows a clear message. `register` sends the visitor's `locale` (API 0.39.0).

- [x] One order per checkout attempt (2026-12-12): `CheckoutForm` makes one random key per attempt (kept while the request is retried, renewed after a refused order) and `placeOrderAction` sends it as `Idempotency-Key`, so a double tap or a retry after a lost connection never creates two orders (API 0.41.0).

- [x] Error monitoring (2026-12-13): Sentry (EU, project `store-web`): `src/instrumentation-client.ts`, `src/instrumentation.ts` (+ `src/sentry.server.config.ts`, `src/sentry.edge.config.ts`), `src/app/global-error.tsx`, `withSentryConfig` in `next.config.ts` (source maps only when `SENTRY_AUTH_TOKEN` is set). Privacy rules in `src/lib/sentry-privacy.ts`: no user/IP, cookies, headers, bodies, query strings or `#…` parts (order tokens, sign-in links), no session replay, phones/emails masked; 10 % of page loads traced. Env `NEXT_PUBLIC_SENTRY_DSN` (set in Vercel); off without it.

- [x] Unknown first segment = 404 (2026-12-13): `dynamicParams = false` on `src/app/[locale]/layout.tsx`, so bot requests like `/ads.txt` (paths with a dot skip the proxy) never call the API with a bogus locale (was API 422 reported to Sentry as STORE-WEB-1/2).

- [x] Visitor statistics (2026-12-13): `VisitCounter` (layout, in `Suspense`) counts each page opened and each search; `countVisit()` in `src/lib/visits.ts` also reports product page (`ProductView`), add to cart (`cart.add`) and checkout opened (`CheckoutForm`). Events go by `sendBeacon` to our own `/api/visit`, which answers 204 at once and forwards them (`after()`) to `POST /analytics/events` with `x-client-ip` / `x-client-ua` + `STOREFRONT_SECRET`; nothing is stored in the browser and no cookie is used. The API keeps only counters and a one-way daily visitor code (API 0.42.0). Nothing is sent in mock mode or without the secret.

- [x] Security headers (2026-12-13): `next.config.ts` `headers()` on every page — CSP `frame-ancestors 'none'; base-uri 'self'; object-src 'none'` + `X-Frame-Options: DENY` (the checkout cannot be framed by another site), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (no camera/microphone/location), HSTS. A full script CSP (nonces for the ad pixels) can come later.

- [x] Security re-check (2026-12-13): `/brand-icon/{size}` downloads the store icon only from `NEXT_PUBLIC_IMAGE_HOST` or this site (`iconSource` in `src/lib/brand-icon.ts`: no other host, no `//` / `/\` tricks, no redirects), at most 5 MB and 40 M pixels, 10 s timeout; `poweredByHeader: false`; build tools updated (`npm audit` 0).

- [x] Leaked passwords (2026-12-14): sign-up and the reset page show `account.errors.pwned_password` (ar/fr/en) when the API refuses a password found in known data leaks (API 0.43.0).

- [x] CI (2026-12-14): GitHub Actions on every pull request to `main` and every push to `main` — `.github/workflows/ci.yml` (type check, lint, build; `npm audit --audit-level=high`; gitleaks secret scan) and `codeql.yml` (CodeQL `security-extended`, also weekly); `.github/dependabot.yml` (npm + actions, weekly, grouped). Read-only tokens, actions pinned to full commit SHAs, Node 26 like Vercel.

- [x] Track my order (2026-12-15): `/[locale]/track` (`TrackOrderForm`: order number + phone → `trackOrderAction` → `POST /orders/lookup` → opens `/order/{n}?t=`) and `RecentOrders` ("my orders on this device": `src/lib/recent-orders.ts` keeps number + token of the last 10 orders in localStorage, written by `RememberOrder` on the order page; remove button). Links in the side menu, the footer (Help) and the account page; in the sitemap (API 0.44.0).

- [x] Search by relevance (2026-12-16): a search without a chosen order no longer sends `sort=newest`, so the API puts the closest matches first; the API now forgives typos ("jaket"), missing accents and Arabic spelling variants (أ/ا, ة/ه, ى/ي) (API 0.47.0).

- [x] New collections and products open (2026-12-19): the `[locale]` layout's `dynamicParams = false` (unknown locales = 404) also reached `collections/[slug]` and `products/[slug]`, so every collection or product created after the last deploy answered 404 ("page introuvable"); a page-level `dynamicParams = true` does not override it, so both pages dropped their build-time `generateStaticParams` and render on request (API answers still cached, tag `api`). The collection header shows a plain grey block when the API sends no cover (API 0.51.1 now falls back to the linked slide image).

- [x] Collection entrance (2026-12-19): the home hero link prefetches its collection fully (`prefetch` on `AppLink`), so a tap opens it at once instead of waiting ~1.5 s for the server; during the morph the tapped photo stays visible and grows into the cover (`::view-transition-old(collection-hero)` kept opaque, the new cover takes over at the end, so a cover still loading never shows grey); the cover settles from a slight zoom (`hero-settle`), back / share fade in (`fade-late`) and the product rows rise in one after the other (`rise-in`, `--i`), also when the page is opened directly; no "Looks" title when the collection has no looks. Reduced motion turns them off. No API change.

- [x] Lighter collection motion (2026-12-19): the owner found the entrance heavy, so every move is shorter (morph 480 → 320 ms, looks 360 ms, rows 380 ms with 50 ms between them, cover zoom 3 % over 700 ms) and the blur during the morph is gone (blurring a full-screen photo made phones stutter); this also lightens the way back to the home page and the product photo morphs. No API change.

- [x] Whole model on look cards (2026-12-19): collection look cards showed the photo zoomed and cut (`object-cover` on a tall cut-out); the model now stands whole above the name bar (`object-contain object-bottom`, blended with `mix-blend-multiply` like the home look stage). No API change.

- [x] Lighter, softer photos (2026-12-19): `images.formats` AVIF first then WebP (`next.config.ts`; ~20–30 % lighter for recent phones); `FadeImage` (`src/components/FadeImage.tsx`) on product cards, look cards and category cards: a photo still loading when the page becomes interactive fades in on load instead of popping (server HTML and cached photos stay visible, never hidden before the script runs). No API change.

- [x] Lighter hosting CPU (2026-12-20): API answers (and so the pages built from them) are kept for an hour instead of 60 s (`src/lib/api/real.ts`); the API drops the cache (tag `api`) on every dashboard save and on every stock change (new / cancelled / expired / returned order, shop sale, stock received), so nothing is shown stale. Sentry traces 1 % of page loads by default (was 10 %). API 0.51.2.

## Upgrade notes
Things to do when a dependency changes version.
- **Sentry SDK major upgrade:** in `next.config.ts`, `withSentryConfig({ sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN } })` is deprecated since `@sentry/nextjs` 11.x (build warning). When moving to the next major version, replace it with `sourcemaps: { upload: Boolean(process.env.SENTRY_AUTH_TOKEN) }` (check the new docs), then run lint + build and confirm the Vercel build log still says "Successfully uploaded source maps to Sentry".

## Needs from API
(Checkout endpoints `POST /orders/quote`, `POST /orders`, `GET /orders/{n}?token=`, `GET /shipping/wilayas`, `GET /shipping/wilayas/{code}/communes`, `GET /shipping/rules` exist since API 0.3.0.)
Catalog endpoints, all with `?locale=ar|fr|en` returning localized names/descriptions; money as integer DZD.
Shapes the storefront uses today are in `src/lib/api/types.ts` (temporary until generated types exist).
- `GET /catalog/home` → `{ announcement, hero: { title, subtitle, image, collectionSlug }, looks: Look[], rows: { category, products: ProductSummary[] }[] }`
- `GET /catalog/collections/{slug}` → `{ slug, title, heroImage, looks, rows }` (404 if unknown)
- `GET /catalog/products?q=&category=` → `ProductSummary[]` (`id, slug, name, price, compareAtPrice, image{url,alt}, category{slug,name}, isNew`)
- `GET /catalog/products/{slug}` → `Product` = summary + `description, images[], sizes[], variants[{ id, size, color, stock, price, compareAtPrice }]`
- `GET /catalog/products/{slug}/related` → `ProductSummary[]`
- `GET /catalog/site` → `{ announcement: string | null }`
- `GET /catalog/sale` → `{ enabled, title, subtitle, products: ProductSummary[] }` (products having a variant with compare-at price > price)
- `GET /catalog/home` also returns `brands: [{ id, slug, name, logo{url,alt}, href }]`, `brandsStrip: { enabled, animated, speed, pauseOnHover, title }` and `offers: [{ id, label, title, subtitle, ctaLabel, href, image, theme: "dark"|"light", countdownEndsAt }]` (already stored in the DB: `brands`, `offers`, settings `brands_strip` / `sale_page`)

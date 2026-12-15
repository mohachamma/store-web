/** Mock adapter with sample data (enabled by NEXT_PUBLIC_USE_MOCK=true). */
import type { Locale } from "@/i18n/routing";
import { findBundles, unitsOf } from "@/lib/looks";
import type {
  SizeGuide,
  CatalogFilters,
  ProductQuery,
  Category,
  CategoryRow,
  CollectionPage,
  HomeContent,
  Brand,
  Commune,
  Look,
  Offer,
  Product,
  ProductSummary,
  OrderQuote,
  OrderView,
  QuoteInput,
  StoreApi,
  Wilaya,
} from "./types";

type T = Record<Locale, string>;

const categories: Record<string, T> = {
  outerwear: { ar: "ملابس خارجية", fr: "Vestes & manteaux", en: "Outerwear" },
  tops: { ar: "قمصان وتيشرتات", fr: "Hauts", en: "Tops" },
  footwear: { ar: "أحذية", fr: "Chaussures", en: "Footwear" },
  bottoms: { ar: "سراويل", fr: "Bas", en: "Bottoms" },
};

interface Seed {
  slug: string;
  art: string;
  category: keyof typeof categories;
  name: T;
  description: T;
  price: number;
  compareAt?: number;
  isNew?: boolean;
  shoes?: boolean;
  soldOut?: string[];
  /** Other colors the same piece comes in (same sizes and price). */
  alsoIn?: string[];
}

const APPAREL: string[] = ["XS", "S", "M", "L", "XL"];
const SHOES: string[] = ["40", "41", "42", "43", "44"];

const seeds: Seed[] = [
  { slug: "nylon-zip-hoodie", art: "hoodie-stone", category: "outerwear", price: 7900, isNew: true,
    name: { ar: "هودي بسحاب نايلون", fr: "Hoodie zippé en nylon", en: "Nylon Full Zip Hoodie" },
    description: { ar: "هودي بسحاب كامل بقصّة قصيرة قليلاً وأكمام واسعة وقبعة تبقى منتصبة. قطعة أساسية لكل يوم.", fr: "Hoodie zippé légèrement court, manches amples et capuche qui garde sa forme. Une pièce essentielle du quotidien.", en: "A full zip hoodie with a slightly cropped fit, voluminous sleeves and a hood that holds its shape. An everyday staple." } },
  { slug: "denim-track-jacket", art: "jacket-denim", category: "outerwear", price: 6900, compareAt: 8500,
    name: { ar: "جاكيت جينز", fr: "Veste en jean", en: "Denim Track Jacket" },
    description: { ar: "جاكيت جينز مغسول بجيبين على الصدر وقصّة مريحة.", fr: "Veste en jean délavé, deux poches poitrine, coupe décontractée.", en: "Washed denim jacket with two chest pockets and a relaxed fit." } },
  { slug: "hooded-deck-coat", art: "coat-sand", category: "outerwear", price: 12900,
    name: { ar: "معطف طويل بقبعة", fr: "Manteau long à capuche", en: "Hooded Deck Coat" },
    description: { ar: "معطف طويل دافئ بأزرار أمامية ولون رملي هادئ.", fr: "Manteau long et chaud, boutonné, couleur sable.", en: "A long, warm coat with front buttons in a soft sand tone." } },
  { slug: "utility-jacket", art: "jacket-olive", category: "outerwear", price: 8400, isNew: true, alsoIn: ["black"],
    name: { ar: "جاكيت عملي زيتي", fr: "Veste utilitaire olive", en: "Olive Utility Jacket" },
    description: { ar: "جاكيت متين بلون زيتي مع جيوب عملية.", fr: "Veste robuste olive avec poches utilitaires.", en: "A sturdy olive jacket with utility pockets." } },
  { slug: "charcoal-overcoat", art: "coat-charcoal", category: "outerwear", price: 13900,
    name: { ar: "معطف رمادي داكن", fr: "Pardessus anthracite", en: "Charcoal Overcoat" },
    description: { ar: "معطف كلاسيكي بلون رمادي داكن يناسب كل الإطلالات.", fr: "Pardessus classique anthracite, facile à porter.", en: "A classic charcoal overcoat that works with everything." } },
  { slug: "essential-hoodie-black", art: "hoodie-black", category: "outerwear", price: 5900,
    soldOut: ["XS"],
    name: { ar: "هودي أسود أساسي", fr: "Hoodie essentiel noir", en: "Essential Hoodie Black" },
    description: { ar: "هودي قطني ناعم بلون أسود.", fr: "Hoodie en coton doux, noir.", en: "Soft cotton hoodie in black." } },
  { slug: "henley-pullover", art: "shirt-plaid", category: "tops", price: 4200,
    name: { ar: "قميص مربعات", fr: "Chemise à carreaux", en: "Plaid Flannel Shirt" },
    description: { ar: "قميص فلانيل بمربعات حمراء، دافئ ومريح.", fr: "Chemise en flanelle à carreaux rouges, chaude et confortable.", en: "A warm, comfortable red plaid flannel shirt." } },
  { slug: "oxford-shirt-white", art: "shirt-white", category: "tops", price: 3900,
    name: { ar: "قميص أكسفورد أبيض", fr: "Chemise Oxford blanche", en: "White Oxford Shirt" },
    description: { ar: "قميص أبيض كلاسيكي من قماش أكسفورد.", fr: "Chemise blanche classique en tissu Oxford.", en: "A classic white Oxford cloth shirt." } },
  { slug: "heavy-tee-cream", art: "tee-cream", category: "tops", price: 2400, isNew: true,
    name: { ar: "تيشرت سميك كريمي", fr: "T-shirt épais crème", en: "Heavy Tee Cream" },
    description: { ar: "تيشرت قطني سميك بقصّة واسعة.", fr: "T-shirt en coton épais, coupe ample.", en: "Heavyweight cotton tee with a boxy fit." } },
  { slug: "heavy-tee-black", art: "tee-black", category: "tops", price: 2400,
    name: { ar: "تيشرت سميك أسود", fr: "T-shirt épais noir", en: "Heavy Tee Black" },
    description: { ar: "تيشرت قطني سميك بقصّة واسعة.", fr: "T-shirt en coton épais, coupe ample.", en: "Heavyweight cotton tee with a boxy fit." } },
  { slug: "black-skate-mid", art: "sneaker-black", category: "footwear", price: 9800, shoes: true,
    name: { ar: "حذاء رياضي أسود", fr: "Baskets mi-hautes noires", en: "Black Skate Mid Sneaker" },
    description: { ar: "حذاء رياضي متوسط الارتفاع بنعل أبيض.", fr: "Baskets mi-hautes, semelle blanche.", en: "Mid-top sneaker with a white sole." } },
  { slug: "red-skate-mid", art: "sneaker-red", category: "footwear", price: 9800, shoes: true, isNew: true,
    name: { ar: "حذاء رياضي أحمر", fr: "Baskets mi-hautes rouges", en: "Red Skate Mid Sneaker" },
    description: { ar: "حذاء رياضي متوسط الارتفاع باللون الأحمر.", fr: "Baskets mi-hautes rouges.", en: "Mid-top sneaker in red." } },
  { slug: "tear-away-sneaker", art: "sneaker-navy", category: "footwear", price: 8900, compareAt: 10900, shoes: true,
    name: { ar: "حذاء رياضي كحلي", fr: "Baskets bleu marine", en: "Navy Low Sneaker" },
    description: { ar: "حذاء رياضي منخفض بلون كحلي.", fr: "Baskets basses bleu marine.", en: "Low-top sneaker in navy." } },
  { slug: "chelsea-boot", art: "boot-cream", category: "footwear", price: 11500, shoes: true, soldOut: ["40"],
    name: { ar: "حذاء تشيلسي", fr: "Bottines Chelsea", en: "Chelsea Boot" },
    description: { ar: "حذاء تشيلسي من الجلد المدبوغ بلون كريمي.", fr: "Bottines Chelsea en suède crème.", en: "Chelsea boot in cream suede." } },
  { slug: "quilted-pant", art: "pants-black", category: "bottoms", price: 5900, alsoIn: ["sand"],
    name: { ar: "سروال مبطّن أسود", fr: "Pantalon matelassé noir", en: "Quilted Pant Black" },
    description: { ar: "سروال مريح مبطّن بخصر مرن.", fr: "Pantalon matelassé confortable, taille élastique.", en: "A comfortable quilted pant with an elastic waist." } },
  { slug: "slim-denim-jean", art: "jeans-light", category: "bottoms", price: 5400, isNew: true,
    name: { ar: "جينز ضيّق فاتح", fr: "Jean slim clair", en: "Slim Denim Jean" },
    description: { ar: "جينز بقصّة ضيقة ولون أزرق فاتح.", fr: "Jean coupe slim, bleu clair.", en: "Slim-fit jean in light blue." } },
];

const img = (art: string, n: number, alt: string) => ({ url: `/placeholders/${art}-${n}.svg`, alt });

function toCategory(slug: string, locale: Locale): Category {
  return { slug, name: categories[slug]?.[locale] ?? slug };
}

const MOCK_HEX: Record<string, string> = { black: "#111111", cream: "#f1e9d8", sand: "#c9ad82", stone: "#bdb3a2", charcoal: "#3a3a3a", denim: "#4a6fa5", olive: "#6b6b3a", white: "#ffffff", red: "#c0392b" };

/** Mock products take a brand in turn, so the brand pages can be tried without the API. */
const brandOf = (slug: string) => {
  const [bslug, bname] = brandSeeds[[...slug].reduce((n, ch) => n + ch.charCodeAt(0), 0) % brandSeeds.length]!;
  return { slug: bslug, name: bname };
};

const L = (ar: string, fr: string, en: string) => ({ ar, fr, en });
/** One sample size guide for apparel and one for shoes (mock mode only). */
function mockGuide(id: string, locale: Locale): SizeGuide | null {
  const pick = (v: { ar: string; fr: string; en: string }) => v[locale];
  if (id === "sg_shoes")
    return {
      id, title: pick(L("دليل مقاسات الأحذية", "Guide des pointures", "Shoe size guide")), intro: null, unit: "cm",
      columns: [{ key: "eu", label: pick(L("أوروبي", "EU", "EU")) }, { key: "uk", label: "UK" }, { key: "foot", label: pick(L("طول القدم", "Longueur du pied", "Foot length")) }],
      rows: [["39", "6", "24.6"], ["40", "6.5", "25.3"], ["41", "7.5", "26"], ["42", "8", "26.6"], ["43", "9", "27.3"], ["44", "9.5", "28"]].map(([size, uk, foot]) => ({ size: size!, values: [size!, uk!, foot!], fit: null })),
      howToMeasure: pick(L("- ضع قدمك على ورقة مقابل الحائط.\n- علّم أطول نقطة وقِس المسافة بالسنتيمتر.", "- Posez le pied sur une feuille contre un mur.\n- Marquez le point le plus long et mesurez en cm.", "- Stand on a sheet of paper against a wall.\n- Mark the longest point and measure in cm.")),
      image: null, fitNote: null, hasFinder: false,
    };
  if (id !== "sg_apparel") return null;
  return {
    id, title: pick(L("دليل المقاسات", "Guide des tailles", "Size guide")), intro: pick(L("قياسات الجسم بالسنتيمتر.", "Mesures du corps en centimètres.", "Body measurements in centimetres.")), unit: "cm",
    columns: [{ key: "chest", label: pick(L("الصدر", "Poitrine", "Chest")) }, { key: "waist", label: pick(L("الخصر", "Taille", "Waist")) }, { key: "length", label: pick(L("الطول الكلي", "Longueur", "Length")) }],
    rows: ([["XS", "84-88", "70-74", "68", 155, 165, 45, 55], ["S", "88-94", "74-80", "70", 160, 170, 52, 64], ["M", "94-100", "80-86", "72", 168, 178, 62, 74], ["L", "100-106", "86-92", "74", 174, 184, 72, 84], ["XL", "106-112", "92-98", "76", 178, 190, 82, 94]] as const).map(([size, a, b, c, h1, h2, w1, w2]) => ({ size, values: [a, b, c], fit: { heightMin: h1, heightMax: h2, weightMin: w1, weightMax: w2 } })),
    howToMeasure: pick(L("- الصدر: قِس حول أعرض جزء من الصدر تحت الإبطين.\n- الخصر: قِس حول أضيق جزء من البطن.\n- الطول: من أعلى الكتف إلى أسفل القطعة.", "- Poitrine : autour de la partie la plus large, sous les bras.\n- Taille : autour de la partie la plus fine.\n- Longueur : du haut de l'épaule au bas du vêtement.", "- Chest: around the fullest part, under the arms.\n- Waist: around the narrowest part.\n- Length: from the top of the shoulder to the hem.")),
    image: null, fitNote: pick(L("قصّة عادية. إن كنت بين مقاسين فاختر الأكبر لراحة أكثر.", "Coupe normale. Entre deux tailles, prenez la plus grande pour plus d'aisance.", "Regular fit. Between two sizes, take the larger one for more room.")), hasFinder: true,
  };
}

function toProduct(s: Seed, locale: Locale): Product {
  const sizes = s.shoes ? SHOES : APPAREL;
  const name = s.name[locale];
  return {
    id: `p_${s.slug}`,
    slug: s.slug,
    name,
    brand: brandOf(s.slug),
    price: s.price,
    compareAtPrice: s.compareAt ?? null,
    image: img(s.art, 1, name),
    category: toCategory(s.category, locale),
    isNew: Boolean(s.isNew),
    // A few sample products carry stars, so cards and the product page can be seen with reviews.
    rating: s.slug.length % 3 === 0 ? null : { average: [4.6, 4.2, 4.8, 3.9][s.slug.length % 4]!, count: 3 + (s.slug.length % 9) },
    colors: [s.art.split("-")[1] ?? "default", ...(s.alsoIn ?? [])].map((c) => ({ name: c, hex: MOCK_HEX[c] ?? null, image: null })),
    description: s.description[locale],
    audience: WOMEN.has(s.slug) ? "women" : MEN.has(s.slug) ? "men" : "unisex",
    categoryPath: [toCategory(s.category, locale)],
    sizeGuide: mockGuide(s.shoes ? "sg_shoes" : "sg_apparel", locale),
    images: [1, 2, 3].map((n) => ({ ...img(s.art, n, name), color: null })),
    sizes,
    variants: sizes.map((size, i) => ({
      id: `v_${s.slug}_${size}`,
      size,
      color: s.art.split("-")[1] ?? "default",
      colorHex: MOCK_HEX[s.art.split("-")[1] ?? ""] ?? null,
      stock: s.soldOut?.includes(size) ? 0 : 2 + ((i * 7) % 9),
      price: s.price,
      compareAtPrice: s.compareAt ?? null,
    })).concat((s.alsoIn ?? []).flatMap((color) => sizes.map((size, i) => ({
      id: `v_${s.slug}_${color}_${size}`,
      size,
      color,
      colorHex: MOCK_HEX[color] ?? null,
      stock: 1 + ((i * 5) % 7),
      price: s.price,
      compareAtPrice: s.compareAt ?? null,
    })))),
  };
}

const summary = (p: Product): ProductSummary => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  price: p.price,
  compareAtPrice: p.compareAtPrice,
  image: p.image,
  category: p.category,
  brand: p.brand,
  isNew: p.isNew,
  rating: p.rating,
  colors: [...new Map(p.variants.filter((v) => v.color).map((v) => [v.color, { name: v.color, hex: v.colorHex, image: p.images.find((i) => i.color === v.color)?.url ?? null }])).values()],
});

const all = (locale: Locale) => seeds.map((s) => toProduct(s, locale));

type LookSeed = { id: string; slugs: string[]; colors: (string | null)[]; percent: number | null; name: Record<Locale, string> | null; versions?: { image: string; colors: (string | null)[] }[] };
const LOOK_SEEDS: LookSeed[] = [
  { id: "look-1", slugs: ["utility-jacket", "quilted-pant"], colors: ["olive", "black"], percent: 10,
    versions: [
      { image: "/placeholders/look-1-cutout-black.svg", colors: ["black", "black"] },
      { image: "/placeholders/look-1-cutout-black-sand.svg", colors: ["black", "sand"] },
    ], name: { ar: "ستايل الشتاء", fr: "Style hiver", en: "Winter style" } },
  { id: "look-2", slugs: ["essential-hoodie-black", "quilted-pant"], colors: [null, null], percent: 15, name: { ar: "كاجوال أسود", fr: "Casual noir", en: "Black casual" } },
  { id: "look-3", slugs: ["charcoal-overcoat", "slim-denim-jean"], colors: [null, null], percent: null, name: null },
  { id: "look-4", slugs: ["henley-pullover", "quilted-pant"], colors: [null, null], percent: 10, name: null },
];

const looks = (locale: Locale): Look[] => {
  const alt = { ar: "إطلالة", fr: "Look", en: "Look" }[locale];
  return LOOK_SEEDS.map((l, i) => ({
    id: l.id,
    image: { url: `/placeholders/look-${i + 1}-cutout.svg`, alt: l.name?.[locale] ?? `${alt} ${i + 1}` },
    name: l.name?.[locale] ?? null,
    discountPercent: l.percent,
    productSlugs: l.slugs,
    ...lookColors(l, l.name?.[locale] ?? `${alt} ${i + 1}`),
  }));
};

/** `pieceColors` + `versions` of a sample look (same shape as the API). */
function lookColors(l: LookSeed, alt: string) {
  const dot = (slug: string, color: string | null) => (color ? [{ slug, color, hex: MOCK_HEX[color] ?? null }] : []);
  return {
    pieceColors: l.slugs.flatMap((slug, i) => dot(slug, l.colors[i] ?? null)),
    versions: (l.versions ?? []).map((v, n) => ({
      id: `00000000-0000-4000-8000-${String(n + 1).padStart(12, "0")}`,
      image: { url: v.image, alt },
      colors: l.slugs.flatMap((slug, i) => dot(slug, v.colors[i] ?? null)),
    })),
  };
}

/** Look bundles of the sample catalog (same rule as the API). */
const mockLookInfos = (locale: Locale) =>
  LOOK_SEEDS.filter((l) => l.percent).map((l) => ({
    id: l.id,
    name: l.name?.[locale] ?? null,
    percent: l.percent!,
    productIds: l.slugs.map((slug) => all("ar").find((p) => p.slug === slug)?.id ?? slug),
  }));

function rows(locale: Locale, order: string[]): CategoryRow[] {
  const products = all(locale);
  return order.map((slug) => ({
    category: toCategory(slug, locale),
    products: products.filter((p) => p.category.slug === slug).map(summary),
  }));
}

const brandSeeds: [string, string][] = [
  ["atlas", "ATLAS"], ["nordik", "NORDIK"], ["maison-alba", "Maison Alba"], ["kasbah", "KASBAH"],
  ["oasis", "OASIS"], ["tamda", "tamda"], ["riviera", "RIVIERA"], ["sahari", "SAHARI"],
];
const brands = (): Brand[] =>
  brandSeeds.map(([slug, name]) => ({ id: `b_${slug}`, slug, name, logo: { url: `/placeholders/brands/${slug}.svg`, alt: name }, href: null }));

const offers = (locale: Locale): Offer[] => [
  {
    id: "o_friday",
    label: { ar: "عرض محدود", fr: "Offre limitée", en: "Limited offer" }[locale],
    title: { ar: "خصم 35% يوم الجمعة فقط", fr: "-35% ce vendredi seulement", en: "35% off only this Friday" }[locale],
    subtitle: { ar: "واحصل على هدية مميزة", fr: "et recevez un cadeau", en: "and get a special gift" }[locale],
    ctaLabel: { ar: "اغتنم العرض", fr: "J'en profite", en: "Grab it now" }[locale],
    href: "/sale",
    image: { url: "/placeholders/offer-1.svg", alt: "" },
    theme: "dark",
    countdownEndsAt: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString(),
  },
];

const saleProducts = (locale: Locale) =>
  all(locale)
    .filter((p) => p.variants.some((v) => v.compareAtPrice && v.compareAtPrice > v.price))
    .map(summary);

const delay = <V>(v: V) => Promise.resolve(v);

const wilayas = [
  { code: 16, ar: "الجزائر", fr: "Alger", home: 500, desk: 350 },
  { code: 31, ar: "وهران", fr: "Oran", home: 700, desk: 450 },
  { code: 25, ar: "قسنطينة", fr: "Constantine", home: 700, desk: 450 },
  { code: 9, ar: "البليدة", fr: "Blida", home: 500, desk: 350 },
  { code: 19, ar: "سطيف", fr: "Sétif", home: 800, desk: 550 },
  { code: 30, ar: "ورقلة", fr: "Ouargla", home: 1200, desk: 800 },
];

const g = globalThis as unknown as { __mockOrders?: Map<string, OrderView> };
const mockOrders = () => (g.__mockOrders ??= new Map());

/** Same rules as the API (prices from the catalog, delivery fee, free delivery over 10 000 DA, code WELCOME10). */
function priceMock(input: QuoteInput) {
  const items: OrderQuote["items"] = [];
  const units: { productId: string; price: number; qty: number }[] = [];
  for (const it of input.items) {
    const seed = seeds.find((s) => `v_${s.slug}_` === it.variantId.slice(0, `v_${s.slug}_`.length));
    const p = seed ? toProduct(seed, "ar") : null;
    const v = p?.variants.find((x) => x.id === it.variantId);
    if (!p || !v) return { ok: false as const, code: "item_unavailable", message: "One of the items is no longer available" };
    if (v.stock < it.quantity) return { ok: false as const, code: "out_of_stock", message: `Not enough stock for ${p.name}` };
    items.push({ variantId: v.id, productSlug: p.slug, name: p.name, size: v.size, color: v.color, unitPrice: v.price, quantity: it.quantity, lineTotal: v.price * it.quantity });
    units.push({ productId: p.id, price: v.price, qty: it.quantity });
  }
  const subtotal = items.reduce((n, i) => n + i.lineTotal, 0);
  const w = wilayas.find((x) => x.code === input.wilayaCode);
  if (!w) return { ok: false as const, code: "invalid_wilaya", message: "Delivery is not available to this wilaya" };
  const freeShipping = subtotal >= 10000;
  const shippingFee = freeShipping ? 0 : input.deliveryType === "desk" ? w.desk : w.home;
  const code = input.discountCode?.trim().toUpperCase();
  let discount: OrderQuote["discount"] = null;
  if (code) {
    if (code !== "WELCOME10") return { ok: false as const, code: "invalid_code", message: "This discount code is not valid" };
    if (subtotal < 3000) return { ok: false as const, code: "code_min_subtotal", message: "This code needs a minimum order of 3000 DA" };
    discount = { code, amount: Math.floor(subtotal / 10) };
  }
  let looks = findBundles(mockLookInfos(input.locale ?? "ar"), unitsOf(units));
  let lookDiscount = looks.reduce((n, l) => n + l.amount, 0);
  let discountCodeIgnored = false;
  if (discount && lookDiscount > 0) {
    if (discount.amount > lookDiscount) {
      looks = [];
      lookDiscount = 0;
    } else {
      discount = null;
      discountCodeIgnored = true;
    }
  }
  const discountTotal = (discount?.amount ?? 0) + lookDiscount;
  return { ok: true as const, value: { items, subtotal, shippingFee, freeShipping, discountTotal, discount, looks, lookDiscount, discountCodeIgnored, total: subtotal + shippingFee - discountTotal } satisfies OrderQuote };
}

const WOMEN = new Set(["hooded-deck-coat", "oxford-shirt-white", "heavy-tee-cream", "chelsea-boot", "slim-denim-jean"]);
const MEN = new Set(["nylon-zip-hoodie", "utility-jacket", "black-skate-mid", "red-skate-mid"]);

/** Same filtering rules as the real API, over the sample catalog. */
function filterMock(query: ProductQuery, locale: Locale): Product[] {
  const needle = query.q?.trim().toLowerCase();
  const list = all(locale)
    .filter((p) => !query.category || p.category.slug === query.category)
    .filter((p) => !query.brand || p.brand?.slug === query.brand)
    .filter((p) => !query.audience || (query.audience === "women" ? !MEN.has(p.slug) : query.audience === "men" ? !WOMEN.has(p.slug) : false)) // no kids items in the sample catalog
    .filter((p) => !needle || p.name.toLowerCase().includes(needle) || p.category.name.toLowerCase().includes(needle) || p.slug.includes(needle))
    .filter((p) => query.minPrice === undefined || p.price >= query.minPrice)
    .filter((p) => query.maxPrice === undefined || p.price <= query.maxPrice)
    .filter((p) => (!query.size && !query.color) || p.variants.some((v) => v.stock > 0 && (!query.size || v.size === query.size) && (!query.color || v.color.toLowerCase() === query.color.toLowerCase())));
  const by = {
    newest: (a: Product, b: Product) => Number(b.isNew) - Number(a.isNew),
    price_asc: (a: Product, b: Product) => a.price - b.price,
    price_desc: (a: Product, b: Product) => b.price - a.price,
    discount: (a: Product, b: Product) => (b.compareAtPrice ? 1 - b.price / b.compareAtPrice : 0) - (a.compareAtPrice ? 1 - a.price / a.compareAtPrice : 0),
  }[query.sort ?? "newest"];
  return [...list].sort(by);
}

const PAGES = [
  { slug: "terms", title: "الشروط والأحكام" },
  { slug: "privacy", title: "سياسة الخصوصية" },
  { slug: "returns", title: "الإرجاع والتبديل" },
  { slug: "shipping", title: "سياسة التوصيل" },
  { slug: "cod", title: "الدفع عند الاستلام" },
];

export const mockApi: StoreApi = {
  getHome: (locale) =>
    delay<HomeContent>({
      announcement: null,
      hero: {
        title: { ar: "تشكيلة الشتاء", fr: "Collection hiver", en: "Winter Collection" }[locale],
        subtitle: { ar: "قطع دافئة بخطوط بسيطة", fr: "Des pièces chaudes aux lignes simples", en: "Warm pieces, simple lines" }[locale],
        image: { url: "/placeholders/hero-1.svg", alt: "" },
        href: "/collections/winter",
        collectionSlug: "winter",
      },
      looks: looks(locale),
      rows: rows(locale, ["outerwear", "footwear", "tops", "bottoms"]),
      brands: brands(),
      brandsStrip: {
        enabled: true,
        animated: true,
        speed: 30,
        pauseOnHover: true,
        title: { ar: "علاماتنا التجارية", fr: "Nos marques", en: "Our brands" }[locale],
      },
      offers: offers(locale),
      whyUs: {
        title: { ar: "لماذا نحن", fr: "Pourquoi nous", en: "Why shop with us" }[locale],
        items: [
          { icon: "truck", title: { ar: "توصيل إلى 58 ولاية", fr: "Livraison dans 58 wilayas", en: "Delivery to 58 wilayas" }[locale], text: null },
          { icon: "card", title: { ar: "ادفع عند الاستلام", fr: "Paiement à la livraison", en: "Pay on delivery" }[locale], text: null },
          { icon: "refresh", title: { ar: "تبديل سهل", fr: "Échange facile", en: "Easy exchanges" }[locale], text: null },
          { icon: "headset", title: { ar: "خدمة زبائن", fr: "Service client", en: "Customer care" }[locale], text: null },
        ],
      },
      categoryCards: [
        { id: "hc1", title: { ar: "رجال", fr: "Homme", en: "Men" }[locale], subtitle: null, image: { url: "/placeholders/hoodie-black-1.svg", alt: "" }, href: "/search?category=outerwear" },
        { id: "hc2", title: { ar: "كاجوال", fr: "Casual", en: "Casual" }[locale], subtitle: null, image: { url: "/placeholders/tee-cream-1.svg", alt: "" }, href: "/search?category=tops" },
      ],
      newsletter: {
        title: { ar: "كن أول من يعلم", fr: "Soyez les premiers informés", en: "Be the first to know" }[locale],
        subtitle: { ar: "اترك بريدك لتصلك العروض.", fr: "Laissez votre e-mail.", en: "Leave your email." }[locale],
        button: { ar: "اشترك", fr: "S'abonner", en: "Subscribe" }[locale],
      },
    }),

  getCollection: (slug, locale) =>
    delay<CollectionPage | null>(
      slug === "winter"
        ? {
            slug,
            title: { ar: "تشكيلة الشتاء", fr: "Collection hiver", en: "Winter Collection" }[locale],
            heroImage: { url: "/placeholders/hero-1.svg", alt: "" },
            looks: looks(locale),
            rows: rows(locale, ["bottoms", "outerwear", "footwear", "tops"]),
          }
        : null,
    ),

  getProduct: (slug, locale) => {
    const seed = seeds.find((s) => s.slug === slug);
    return delay(seed ? toProduct(seed, locale) : null);
  },

  getLook: (id, locale) => {
    const l = LOOK_SEEDS.find((x) => x.id === id);
    const card = looks(locale).find((x) => x.id === id);
    if (!l || !card) return delay(null);
    const items = l.slugs.flatMap((slug, i) => {
      const p = all(locale).find((x) => x.slug === slug);
      return p ? [{ ...summary(p), variants: p.variants, lookColor: l.colors[i] ?? null, sizeGuideId: p.sizeGuide?.id ?? null }] : [];
    });
    return delay({ id, image: card.image, name: card.name, discountPercent: card.discountPercent, items, pieceColors: card.pieceColors, versions: card.versions });
  },

  getSizeGuide: (id, locale) => delay(mockGuide(id, locale)),

  listProducts: (query, locale) => delay(filterMock(query, locale).slice(query.offset ?? 0, (query.offset ?? 0) + (query.limit ?? 48)).map(summary)),

  getFilters: (query, locale) => {
    const matching = filterMock(query, locale);
    const ignoring = (...skip: (keyof ProductQuery)[]) => {
      const q = { ...query };
      for (const k of skip) delete q[k];
      return filterMock(q, locale);
    };
    const inStock = (ps: Product[]) => ps.flatMap((p) => p.variants.filter((v) => v.stock > 0));
    const rank = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];
    const sizes = [...new Set(inStock(ignoring("size")).map((v) => v.size))].sort((a, b) => (rank.indexOf(a) + 1 || 100) - (rank.indexOf(b) + 1 || 100) || a.localeCompare(b));
    const colors = [...new Set(inStock(ignoring("color")).map((v) => v.color))].sort();
    const priced = ignoring("minPrice", "maxPrice");
    const cats = ignoring("category", "size", "color", "minPrice", "maxPrice");
    const categories = [...new Set(cats.map((p) => p.category.slug))].map((slug) => ({ slug, name: cats.find((p) => p.category.slug === slug)!.category.name, count: cats.filter((p) => p.category.slug === slug).length }));
    return delay<CatalogFilters>({
      total: matching.length,
      categories,
      sizes,
      colors,
      colorSwatches: colors.map((name) => ({ name, hex: MOCK_HEX[name] ?? null })),
      priceRange: priced.length ? { min: Math.min(...priced.map((p) => p.price)), max: Math.max(...priced.map((p) => p.price)) } : null,
    });
  },

  getBrandPage: (slug) => {
    const b = brands().find((x) => x.slug === slug);
    return delay(b ? { id: b.id, slug: b.slug, name: b.name, logo: b.logo, href: b.href, productCount: all("fr").filter((x) => x.brand?.slug === slug).length } : null);
  },
  getRelated: (slug, locale) => {
    const current = seeds.find((s) => s.slug === slug);
    return delay(
      all(locale)
        .filter((p) => p.slug !== slug && p.category.slug === current?.category)
        .slice(0, 8)
        .map(summary),
    );
  },

  getSale: (locale) =>
    delay({
      enabled: true,
      title: { ar: "التخفيضات", fr: "Promotions", en: "Sale" }[locale],
      subtitle: { ar: "أفضل العروض لفترة محدودة", fr: "Les meilleures offres, pour une durée limitée", en: "Our best deals, for a limited time" }[locale],
      products: saleProducts(locale),
    }),

  getSite: (locale) =>
    delay({
      announcement: {
        ar: "توصيل مجاني ابتداءً من 10,000 دج · الدفع عند الاستلام في 58 ولاية",
        fr: "Livraison gratuite dès 10 000 DA · Paiement à la livraison dans 58 wilayas",
        en: "Free delivery from 10,000 DA · Cash on delivery in 58 wilayas",
      }[locale],
      disclaimer: {
        ar: "نحن متجر مستقل وغير تابع لأي شركة. جميع العلامات التجارية والشعارات المذكورة ملك لأصحابها.",
        fr: "Nous sommes une boutique indépendante, non affiliée à aucune marque. Toutes les marques et logos cités appartiennent à leurs propriétaires respectifs.",
        en: "We are an independent store, not affiliated with any brand. All trademarks and logos mentioned belong to their respective owners.",
      }[locale],
      brand: { name: "Store", logoUrl: null, iconUrl: null },
      tracking: { metaPixelId: null, tiktokPixelId: null, purchaseOn: "confirmed", consentRequired: true, consentText: null },
    }),

  getWilayas: (locale) => delay(wilayas.map((w) => ({ code: w.code, name: locale === "ar" ? w.ar : w.fr, homeFee: w.home, deskFee: w.desk })) as Wilaya[]),

  getCommunes: (code, locale) =>
    delay(
      Array.from({ length: 6 }, (_, i): Commune => ({
        id: code * 100 + i,
        name: locale === "ar" ? `بلدية ${i + 1}` : `Commune ${i + 1}`,
        daira: null,
      })),
    ),

  getShippingRules: () => delay({ freeShippingOver: 10000 }),

  getPaymentMethods: () => delay({ cod: true, card: false }),

  quote: (input) => delay(priceMock(input)),

  createOrder: async (body) => {
    const priced = priceMock(body);
    if (!priced.ok) return priced;
    const orders = mockOrders();
    const orderNumber = 1001 + orders.size;
    const token = crypto.randomUUID();
    orders.set(`${orderNumber}:${token}`, {
      orderNumber, status: "pending", paymentMethod: "cod", paymentStatus: "unpaid", deliveryType: body.deliveryType,
      wilaya: wilayas.find((w) => w.code === body.wilayaCode)?.ar ?? "", subtotal: priced.value.subtotal, shippingFee: priced.value.shippingFee,
      discountTotal: priced.value.discountTotal, lookDiscount: priced.value.lookDiscount, total: priced.value.total, trackingNumber: null, deliveryStatus: null, carrierTrackingUrl: null, whatsappConfirmUrl: `https://wa.me/213550000000?text=${encodeURIComponent(`مرحباً، أؤكد طلبي رقم #${orderNumber} ✅`)}`, createdAt: new Date().toISOString(),
      canReview: false,
      items: priced.value.items.map(({ productSlug, name, size, color, unitPrice, quantity, lineTotal }) => ({ id: crypto.randomUUID(), name, size, color, unitPrice, quantity, lineTotal, productSlug, image: null, review: null })),
    });
    return { ok: true, value: { orderNumber, token, status: "pending", paymentMethod: "cod", checkoutUrl: null, subtotal: priced.value.subtotal, shippingFee: priced.value.shippingFee, discountTotal: priced.value.discountTotal, total: priced.value.total } };
  },

  getOrder: (n, token) => delay(mockOrders().get(`${n}:${token}`) ?? null),

  // Mock orders keep no phone: any plausible phone finds an existing order number.
  lookupOrder: async (orderNumber, phone) => {
    if (!/^(\+213|0)[5-7]\d{8}$/.test(phone.replace(/[\s.-]/g, ""))) return { ok: false, code: "invalid_phone", message: "Invalid phone number" };
    const key = [...mockOrders().keys()].find((k) => k.startsWith(`${orderNumber}:`));
    return key ? { ok: true, value: { orderNumber, token: key.split(":")[1]! } } : { ok: false, code: "order_not_found", message: "Not found" };
  },

  getCollections: async (locale) => [{ slug: "winter", title: { ar: "تشكيلة الشتاء", fr: "Collection hiver", en: "Winter Collection" }[locale] }],
  getMenPage: async (locale) => ({ enabled: true, title: { ar: "رجال", fr: "Homme", en: "Men" }[locale], subtitle: { ar: "أحدث ملابس الرجال", fr: "Les dernières nouveautés pour lui", en: "The latest for him" }[locale], heroImage: null }),
  getKidsPage: async (locale) => ({ enabled: true, title: { ar: "أطفال", fr: "Enfant", en: "Kids" }[locale], subtitle: { ar: "ملابس الأولاد والبنات", fr: "Garçon et fille", en: "Boys and girls" }[locale], heroImage: null }),
  getCategoryTree: async (audience, locale) => {
    const counts = new Map<string, number>();
    for (const p of filterMock({ audience }, locale)) counts.set(p.category.slug, (counts.get(p.category.slug) ?? 0) + 1);
    return delay(Object.keys(categories).filter((slug) => counts.has(slug)).map((slug) => ({ slug, name: toCategory(slug, locale).name, parentSlug: null, depth: 0, productCount: counts.get(slug)!, image: null })));
  },
  getWomenPage: async (locale) => ({ enabled: true, title: { ar: "نساء", fr: "Femme", en: "Women" }[locale], subtitle: { ar: "أحدث ملابس النساء", fr: "Les dernières nouveautés pour elle", en: "The latest for her" }[locale], heroImage: null }),
  getPages: async () => PAGES.map(({ slug, title }) => ({ slug, title })),
  getPage: async (slug) => {
    const p = PAGES.find((x) => x.slug === slug);
    return p ? { slug, title: p.title, body: "## مسودة\nنص تجريبي لهذه الصفحة.\n\n- نقطة أولى\n- نقطة ثانية", isDraft: true, draftNotice: "مسودة — يجب أن يراجعها محامٍ قبل الإطلاق.", updatedAt: new Date().toISOString() } : null;
  },
  getStoreInfo: async () => ({ phone: "0550 12 34 56", email: "hello@store.test", address: "الجزائر العاصمة", hours: "كل يوم 9:00 – 18:00", whatsappUrl: "https://wa.me/213550123456", siteTitle: null, siteDescription: null }),
  subscribeNewsletter: async () => ({ ok: true, value: { ok: true } }),
  getReviews: async (slug, q) => {
    const p = seeds.find((s) => s.slug === slug);
    if (!p) return null;
    const base = [
      { rating: 5, name: "أمينة ب.", body: "القماش ممتاز والمقاس مضبوط تماماً. وصلني في يومين.", photos: [`/placeholders/${p.art}-1.svg`] },
      { rating: 4, name: "Karim", body: "Très bonne qualité, la taille taille un peu grand : prenez une taille en dessous.", photos: [] },
      { rating: 5, name: "Sara", body: "", photos: [] },
      { rating: 3, name: "يونس", body: "جيد لكن اللون أفتح قليلاً من الصورة.", photos: [] },
    ].map((r, i) => ({ ...r, id: `rv_${slug}_${i}`, size: "M", color: p.art.split("-")[1] ?? "", createdAt: new Date(Date.now() - (i + 1) * 5 * 864e5).toISOString(), reply: i === 3 ? { text: "شكراً يونس، سنضيف صورة أوضح للون.", at: new Date().toISOString() } : null }));
    let items = base.filter((r) => (!q.photos || r.photos.length) && (!q.rating || r.rating === q.rating));
    if (q.sort === "best") items = [...items].sort((a, b) => b.rating - a.rating);
    if (q.sort === "worst") items = [...items].sort((a, b) => a.rating - b.rating);
    const off = q.offset ?? 0;
    return { enabled: true, summary: { average: 4.3, count: 4, distribution: [0, 0, 1, 1, 2], withPhotos: 1 }, items: items.slice(off, off + (q.limit ?? 6)), total: items.length };
  },
  submitReview: async (_n, _t, form) => (Number(form.get("rating")) >= 1 ? { ok: true, value: { status: "pending" } } : { ok: false, code: "validation_error", message: "Rating" }),
  requestStockAlert: async ({ phone }) => {
    return /^(?:\+?213|0)?[5-7]\d{8}$/.test(phone.replace(/[\s.-]/g, "")) ? { ok: true, value: { ok: true } } : { ok: false, code: "invalid_phone", message: "Invalid phone" };
  },

  // Accounts in mock mode: any credentials work; data lives in memory for the session of the dev server.
  login: async (email) => ({ ok: true, value: { accessToken: `mock:${email}`, expiresIn: 3600, user: { id: "mock-user", email, role: "customer" } } }),
  confirmSession: async () => ({ ok: true, value: { accessToken: "mock:confirmed", expiresIn: 3600, user: { id: "mock-user", email: "mock@store.test", role: "customer" } } }),
  forgotPassword: async () => ({ ok: true, value: { ok: true } }),
  resetPassword: async () => ({ ok: true, value: { ok: true, email: "mock@store.test" } }),
  register: async ({ email }) => ({ ok: true, value: { confirmationRequired: false, session: { accessToken: `mock:${email}`, expiresIn: 3600, user: { id: "mock-user", email, role: "customer" } } } }),
  getMe: async (token) => (token.startsWith("mock:") ? { id: "mock-user", email: token.slice(5), name: "Mock Customer", phone: null } : null),
  updateMe: async (token, input) => ({ ok: true, value: { id: "mock-user", email: token.slice(5), name: input.name, phone: input.phone } }),
  getMyOrders: async () => [],
  getMyFavorites: async () => ({ ids: [], products: [] }),
  mergeFavorites: async () => ({ ids: [], products: [] }),
  setFavorite: async () => {},
};

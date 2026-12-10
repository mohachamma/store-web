import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProductView } from "@/components/ProductView";
import { Header } from "@/components/Header";
import { ProductCard } from "@/components/ProductCard";
import { Row } from "@/components/Row";
import { JsonLd } from "@/components/JsonLd";
import { ProductReviews } from "@/components/ProductReviews";
import { Breadcrumbs, type Crumb } from "@/components/Breadcrumbs";
import { departmentPage } from "@/components/DepartmentPage";
import { categoryHref, departmentOf, DEPT_PATH } from "@/lib/departments";
import { absoluteUrl, pageMetadata } from "@/config/site";
import { routing, type Locale } from "@/i18n/routing";
import { api } from "@/lib/api";

type Props = { params: Promise<{ locale: Locale; slug: string }> };

// Pre-render product pages so they are ready (and prefetched) when a card is tapped:
// this is what lets the photo morph from the card into the gallery.
export async function generateStaticParams() {
  try {
    const perLocale = await Promise.all(
      routing.locales.map(async (locale) => (await api.listProducts({ limit: 100 }, locale)).map((p) => ({ locale, slug: p.slug }))),
    );
    return perLocale.flat();
  } catch {
    return []; // API not reachable at build time: pages are rendered on demand instead
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await api.getProduct(slug, locale);
  return p ? pageMetadata({ locale, path: `/products/${slug}`, title: p.name, description: p.description, image: p.image.url }) : {};
}

export default async function ProductPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [t, product, related, rules, reviews] = await Promise.all([
    getTranslations("product"),
    api.getProduct(slug, locale),
    api.getRelated(slug, locale),
    api.getShippingRules().catch(() => ({ freeShippingOver: null })),
    api.getReviews(slug, { sort: "recent", limit: 6 }, locale).catch(() => null),
  ]);
  if (!product) notFound();

  // Accueil › Homme › Vestes › Doudounes › <product> (unisex items have no department: their categories open the shop)
  const dept = departmentOf(product.audience);
  const [tNav, tDept, deptPage] = await Promise.all([
    getTranslations("nav"),
    getTranslations("departments"),
    dept ? departmentPage(dept, locale).catch(() => null) : null,
  ]);
  const inDept = dept && deptPage?.enabled ? dept : null;
  const crumbs: Crumb[] = [{ label: tNav("home"), href: "/" }];
  if (inDept && deptPage) {
    crumbs.push({ label: deptPage.title, href: DEPT_PATH[inDept === "boys" || inDept === "girls" ? "kids" : inDept] });
    if (inDept === "boys" || inDept === "girls") crumbs.push({ label: tDept(inDept), href: DEPT_PATH[inDept] });
  }
  const path = product.categoryPath.length ? product.categoryPath : [product.category];
  path.forEach((c, i) => crumbs.push({ label: c.name, href: inDept ? categoryHref(inDept, path.slice(0, i + 1)) : `/search?category=${encodeURIComponent(c.slug)}` }));
  crumbs.push({ label: product.name });

  // Structured data (price, availability, category) so search results can show the product with its price.
  const prices = product.variants.map((v) => v.price);
  const inStock = product.variants.some((v) => v.stock > 0);
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.description || undefined,
      image: product.images.map((i) => absoluteUrl(i.url)),
      sku: product.slug,
      category: product.category.name,
      ...(product.brand ? { brand: { "@type": "Brand", name: product.brand.name } } : {}),
      url: absoluteUrl(`/${locale}/products/${product.slug}`),
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "DZD",
        lowPrice: prices.length ? Math.min(...prices) : product.price,
        highPrice: prices.length ? Math.max(...prices) : product.price,
        offerCount: product.variants.length || 1,
        availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      },
      // Verified reviews (delivered orders only), so search results can show the stars.
      ...(reviews?.enabled && reviews.summary.count > 0 && reviews.summary.average
        ? {
            aggregateRating: { "@type": "AggregateRating", ratingValue: reviews.summary.average, reviewCount: reviews.summary.count, bestRating: 5, worstRating: 1 },
            review: reviews.items.slice(0, 3).map((r) => ({
              "@type": "Review",
              author: { "@type": "Person", name: r.name },
              datePublished: r.createdAt.slice(0, 10),
              reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
              ...(r.body ? { reviewBody: r.body } : {}),
            })),
          }
        : {}),
    },
  ];

  return (
    <>
      <JsonLd data={ld} />
      <Header variant="detail" />
      <main>
        <div className="mx-auto grid max-w-6xl md:grid-cols-[1.15fr_1fr] md:gap-12 md:px-6 md:pt-4">
          <ProductView product={product} freeShippingOver={rules.freeShippingOver} breadcrumb={<Breadcrumbs items={crumbs} className="mb-3" />} />
        </div>
        {reviews?.enabled ? <ProductReviews slug={product.slug} initial={reviews} /> : null}
        {related.length ? (
          <div className="mt-6">
            <Row title={t("related")}>
              {related.map((p) => (
                <ProductCard key={p.id} product={p} morph={false} />
              ))}
            </Row>
          </div>
        ) : null}
      </main>
    </>
  );
}

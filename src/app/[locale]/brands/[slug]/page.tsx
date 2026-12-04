import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Header } from "@/components/Header";
import { ShopView, type ShopParams } from "@/components/ShopView";
import { pageMetadata } from "@/config/site";
import type { Locale } from "@/i18n/routing";
import { api } from "@/lib/api";

type Props = { params: Promise<{ locale: Locale; slug: string }>; searchParams: Promise<ShopParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const [brand, t] = await Promise.all([api.getBrandPage(slug, locale), getTranslations({ locale, namespace: "brandPage" })]);
  if (!brand) return {};
  return await pageMetadata({ locale, path: `/brands/${slug}`, title: brand.name, description: t("description", { name: brand.name }), image: brand.logo.url || null });
}

/** A brand's page: its logo and name (from the dashboard) and every published product of that brand, with the shop's filters. */
export default async function BrandPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [brand, t] = await Promise.all([api.getBrandPage(slug, locale), getTranslations("brandPage")]);
  if (!brand) notFound();
  return (
    <>
      <Header />
      <main className="space-y-4 pt-1">
        <section className="mx-auto max-w-6xl px-4 pt-2 md:px-6">
          <div className="flex items-center gap-5 rounded-[var(--radius-card)] bg-mist p-5 md:gap-8 md:p-8">
            {brand.logo.url ? (
              <Image src={brand.logo.url} alt={brand.name} width={160} height={64} priority className="h-14 w-auto max-w-[150px] object-contain md:h-20 md:max-w-[200px]" />
            ) : null}
            <div className="min-w-0">
              <p className="label text-[11px] text-muted">{t("eyebrow")}</p>
              <h1 className="font-display text-2xl uppercase tracking-[0.08em] md:text-4xl">{brand.name}</h1>
            </div>
          </div>
        </section>
        <ShopView locale={locale} raw={await searchParams} basePath={`/brands/${slug}`} brand={slug} heading={t("products")} headingAs="h2" />
      </main>
    </>
  );
}

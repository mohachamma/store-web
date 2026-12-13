import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Jost, Oswald } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense, type ReactNode } from "react";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { AdPixels } from "@/components/AdPixels";
import { AttributionCapture } from "@/components/AttributionCapture";
import { VisitCounter } from "@/components/VisitCounter";
import { Footer } from "@/components/Footer";
import { MobileTabBar } from "@/components/MobileTabBar";
import { BrandProvider } from "@/components/BrandProvider";
import { getStoreBrand } from "@/lib/brand";
import { brand } from "@/config/brand";
import { siteUrl } from "@/config/site";
import { dirOf, routing, type Locale } from "@/i18n/routing";
import { api } from "@/lib/api";

const latin = Jost({ subsets: ["latin"], variable: "--font-latin", display: "swap" });
const wordmark = Oswald({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-wordmark", display: "swap" });
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-arabic", display: "swap" });

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

// Only ar / fr / en exist: any other first segment (bots asking for /ads.txt, /wp-login.php…) is a plain 404
// before a page or its metadata asks the API for an unknown locale (which answered 422 and showed up as an error).
export const dynamicParams = false;

export const viewport: Viewport = {
  themeColor: brand.colors.paper,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const { name, iconUrl } = await getStoreBrand(locale as Locale);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: t("title", { brand: name }), template: `%s · ${name}` },
    description: t("description"),
    applicationName: name,
    // Only the owner's icon is declared (no file-based favicon.ico: browsers could pick that one instead of it).
    icons: iconUrl
      ? { icon: [{ url: "/brand-icon/32", sizes: "32x32", type: "image/png" }], apple: [{ url: "/brand-icon/180", sizes: "180x180", type: "image/png" }] }
      : { icon: [{ url: "/icon-default.svg", type: "image/svg+xml" }] },
    appleWebApp: { capable: true, title: name, statusBarStyle: "default" },
  };
}

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const site = await api.getSite(locale);

  return (
    <html lang={locale} dir={dirOf(locale)} className={`${latin.variable} ${wordmark.variable} ${arabic.variable}`}>
      <body className="min-h-svh pb-safe-tabbar md:pb-0">
        <NextIntlClientProvider>
          <BrandProvider brand={site.brand}>
            <AnnouncementBar text={site.announcement} />
            <AttributionCapture />
            <Suspense fallback={null}>
              <VisitCounter />
            </Suspense>
            <AdPixels tracking={site.tracking} />
            {children}
            <Footer />
            <MobileTabBar />
          </BrandProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

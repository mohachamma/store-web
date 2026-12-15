import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Header } from "@/components/Header";
import { RecentOrders, TrackOrderForm } from "@/components/TrackOrder";
import { pageMetadata } from "@/config/site";
import type { Locale } from "@/i18n/routing";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "track" });
  return await pageMetadata({ locale, path: "/track", title: t("title"), description: t("intro") });
}

/** "Track my order": the orders of this device, or order number + phone for an order placed elsewhere / without an account. */
export default async function TrackPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("track");
  return (
    <>
      <Header variant="detail" />
      <main className="mx-auto max-w-xl space-y-8 px-4 pb-12 pt-6 md:px-6">
        <div>
          <h1 className="font-display text-2xl uppercase tracking-[0.06em]">{t("title")}</h1>
          <p className="mt-2 text-sm text-muted">{t("intro")}</p>
        </div>
        <RecentOrders />
        <TrackOrderForm />
      </main>
    </>
  );
}

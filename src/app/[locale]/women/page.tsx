import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { DepartmentPage, departmentPage } from "@/components/DepartmentPage";
import type { ShopParams } from "@/components/ShopView";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/config/site";

type Props = { params: Promise<{ locale: Locale }>; searchParams: Promise<ShopParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const page = await departmentPage("women", locale);
  return await pageMetadata({ locale, path: "/women", title: page.title, description: page.subtitle, image: page.heroImage?.url });
}

/** The Women's page. Texts and cover come from the dashboard. */
export default async function Page({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <DepartmentPage dept="women" path={[]} locale={locale} raw={await searchParams} />;
}

import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { DepartmentPage, resolveDepartment } from "@/components/DepartmentPage";
import type { ShopParams } from "@/components/ShopView";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/config/site";
import { categoryHref } from "@/lib/departments";

type Props = { params: Promise<{ locale: Locale; path: string[] }>; searchParams: Promise<ShopParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, path } = await params;
  const { page, chain, current } = await resolveDepartment("women", path.map(decodeURIComponent), locale);
  return await pageMetadata({ locale, path: categoryHref("women", chain), title: `${current?.name ?? page.title} · ${page.title}`, image: current?.image?.url ?? page.heroImage?.url });
}

/** A category of the Women's department: /women/vestes/doudounes. */
export default async function Page({ params, searchParams }: Props) {
  const { locale, path } = await params;
  setRequestLocale(locale);
  return <DepartmentPage dept="women" path={path.map(decodeURIComponent)} locale={locale} raw={await searchParams} />;
}

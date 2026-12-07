import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { DepartmentPage, resolveDepartment } from "@/components/DepartmentPage";
import type { ShopParams } from "@/components/ShopView";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/config/site";
import { categoryHref } from "@/lib/departments";

/** /kids/boys/vestes → the boys department, category path ["vestes"]. */
const split = (path: string[]) => {
  const p = path.map(decodeURIComponent);
  return p[0] === "boys" || p[0] === "girls" ? { dept: p[0] as "boys" | "girls", rest: p.slice(1) } : { dept: "kids" as const, rest: p };
};

type Props = { params: Promise<{ locale: Locale; path: string[] }>; searchParams: Promise<ShopParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, path } = await params;
  const { dept, rest } = split(path);
  const { page, chain, current, subLabel } = await resolveDepartment(dept, rest, locale);
  return await pageMetadata({ locale, path: chain.length ? categoryHref(dept, chain) : `/kids/${dept}`, title: `${current?.name ?? subLabel ?? page.title} · ${page.title}`, image: current?.image?.url ?? page.heroImage?.url });
}

/** Kids: /kids/boys(/vestes…), /kids/girls(/…) or /kids/vestes (all kids). */
export default async function Page({ params, searchParams }: Props) {
  const { locale, path } = await params;
  setRequestLocale(locale);
  const { dept, rest } = split(path);
  return <DepartmentPage dept={dept} path={rest} locale={locale} raw={await searchParams} />;
}

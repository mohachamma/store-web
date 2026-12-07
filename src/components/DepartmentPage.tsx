import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { api } from "@/lib/api";
import type { CategoryNode, Department, KidsPage } from "@/lib/api/types";
import { categoryHref, chainTo, childrenOf, DEPT_PATH } from "@/lib/departments";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";
import { Header } from "./Header";
import { ShopView, type ShopParams } from "./ShopView";

type Top = "women" | "men" | "kids";
const topOf = (d: Department): Top => (d === "boys" || d === "girls" ? "kids" : d);

/** Texts + cover of a department (edited in the dashboard). */
export const departmentPage = (d: Department, locale: Locale): Promise<KidsPage> => {
  const top = topOf(d);
  return top === "women" ? api.getWomenPage(locale) : top === "men" ? api.getMenPage(locale) : api.getKidsPage(locale);
};

/** Everything a department / category page needs: the department's texts, its category tree and the category the path points to. */
export async function resolveDepartment(dept: Department, path: string[], locale: Locale) {
  const [page, tree, t] = await Promise.all([departmentPage(dept, locale), api.getCategoryTree(dept, locale), getTranslations("departments")]);
  if (!page.enabled) notFound();
  const last = path.at(-1);
  const chain = last ? chainTo(tree, last) : [];
  if (last && !chain.length) notFound();
  if (last && chain.map((c) => c.slug).join("/") !== path.join("/")) redirect({ href: categoryHref(dept, chain), locale });
  const subLabel = dept === "boys" || dept === "girls" ? t(dept) : null;
  return { page, tree, chain, current: chain.at(-1) ?? null, subLabel };
}

/**
 * A department (Homme, Femme, Enfant, Enfant › Garçon…) or one of its categories (Homme › Vestes › Doudounes):
 * breadcrumb, the sub-categories to go deeper, then the products with the shop's filters.
 */
export async function DepartmentPage({ dept, path, locale, raw }: { dept: Department; path: string[]; locale: Locale; raw: ShopParams }) {
  const [{ page, tree, chain, current, subLabel }, tNav, t] = await Promise.all([resolveDepartment(dept, path, locale), getTranslations("nav"), getTranslations("departments")]);
  // Old links (/women?category=tops) go to the category's own address.
  if (!path.length && raw.category) {
    const old = chainTo(tree, raw.category);
    if (old.length) redirect({ href: categoryHref(dept, old), locale });
  }
  const top = topOf(dept);
  const crumbs: Crumb[] = [{ label: tNav("home"), href: "/" }, { label: page.title, href: DEPT_PATH[top] }];
  if (subLabel) crumbs.push({ label: subLabel, href: DEPT_PATH[dept] });
  chain.forEach((c, i) => crumbs.push({ label: c.name, href: categoryHref(dept, chain.slice(0, i + 1)) }));
  const here = current ? categoryHref(dept, chain) : DEPT_PATH[dept];
  const subs = childrenOf(tree, current?.slug ?? null);
  const cover = dept === top && !current; // the department's own landing page

  return (
    <>
      <Header />
      <main className="space-y-4 pt-1">
        {cover ? (
          <section className="mx-auto max-w-6xl px-4 pt-2 md:px-6">
            <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-mist">
              {page.heroImage ? <Image src={page.heroImage.url} alt={page.heroImage.alt} fill priority sizes="(min-width: 1152px) 1100px, 100vw" className="object-cover" /> : null}
              <div className={`relative flex min-h-40 flex-col justify-end gap-1 p-6 md:min-h-60 md:p-10 ${page.heroImage ? "bg-gradient-to-t from-black/55 to-transparent text-paper" : ""}`}>
                <h1 className="font-display text-3xl uppercase tracking-[0.08em] md:text-5xl">{page.title}</h1>
                {page.subtitle ? <p className="max-w-xl text-sm opacity-80 md:text-base">{page.subtitle}</p> : null}
              </div>
            </div>
          </section>
        ) : null}
        <div className="mx-auto max-w-6xl space-y-3 px-4 pt-1 md:px-6">
          <Breadcrumbs items={crumbs} />
          {top === "kids" && !current ? (
            <div className="grid grid-cols-2 gap-3">
              {(["boys", "girls"] as const).map((d) => (
                <Link key={d} href={DEPT_PATH[d]} aria-current={dept === d ? "page" : undefined} className={`rounded-[var(--radius-card)] px-4 py-5 text-center font-display text-lg uppercase tracking-[0.08em] transition ${dept === d ? "bg-ink text-paper" : "bg-mist hover:bg-line"}`}>
                  {t(d)}
                </Link>
              ))}
            </div>
          ) : null}
          {subs.length ? <SubCategories subs={subs} dept={dept} chain={chain} here={here} label={t("subcategories")} all={t("all")} /> : null}
        </div>
        <ShopView
          locale={locale}
          raw={raw}
          basePath={here}
          audience={dept}
          category={current?.slug}
          heading={current?.name ?? subLabel ?? page.title}
          headingAs={cover ? "h2" : "h1"}
        />
      </main>
    </>
  );
}

function SubCategories({ subs, dept, chain, here, label, all }: { subs: CategoryNode[]; dept: Department; chain: CategoryNode[]; here: string; label: string; all: string }) {
  const chip = "shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition";
  return (
    <nav aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
      <Link href={here} aria-current="page" className={`${chip} border-ink bg-ink text-paper`}>{all}</Link>
      {subs.map((s) => (
        <Link key={s.slug} href={categoryHref(dept, [...chain, s])} className={`${chip} border-line hover:border-ink`}>
          {s.name} <span className="opacity-60">({s.productCount})</span>
        </Link>
      ))}
    </nav>
  );
}

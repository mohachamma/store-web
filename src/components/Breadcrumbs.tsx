import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { absoluteUrl } from "@/config/site";
import { JsonLd } from "./JsonLd";

export type Crumb = { label: string; href?: string };

/** Accueil › Homme › Vestes › Doudounes — the last item is the current page. Also tells search engines (BreadcrumbList). */
export async function Breadcrumbs({ items, className = "" }: { items: Crumb[]; className?: string }) {
  const [t, locale] = await Promise.all([getTranslations("departments"), getLocale()]);
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, ...(c.href ? { item: absoluteUrl(`/${locale}${c.href === "/" ? "" : c.href}`) } : {}) })),
  };
  return (
    <nav aria-label={t("breadcrumb")} className={className}>
      <JsonLd data={ld} />
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-muted">
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${i}-${c.label}`} className="flex items-center gap-1.5">
              {c.href && !last ? (
                <Link href={c.href} className="underline-offset-4 hover:text-ink hover:underline">{c.label}</Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className={last ? "font-semibold text-ink" : undefined}>{c.label}</span>
              )}
              {last ? null : <span aria-hidden className="opacity-50 rtl:-scale-x-100">›</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

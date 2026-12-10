"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState, useTransition } from "react";
import { reviewsAction } from "@/app/[locale]/review-actions";
import type { Locale } from "@/i18n/routing";
import type { Review, ReviewList, ReviewQuery } from "@/lib/api/types";
import { colorLabel } from "@/lib/colors";
import { CloseIcon } from "./icons";
import { Stars } from "./Stars";

const PAGE = 6;

/** "What customers say": star summary, filters and the verified reviews of a product (from delivered orders only). */
export function ProductReviews({ slug, initial }: { slug: string; initial: ReviewList }) {
  const t = useTranslations("reviews");
  const tc = useTranslations("colors");
  const locale = useLocale() as Locale;
  const [query, setQuery] = useState<ReviewQuery>({ sort: "recent" });
  const [items, setItems] = useState<Review[]>(initial.items);
  const [total, setTotal] = useState(initial.total);
  const [pending, start] = useTransition();
  const [photo, setPhoto] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const { summary } = initial;
  const fmtNum = (n: number) => n.toLocaleString(locale === "ar" ? "ar-DZ" : locale);
  const date = new Intl.DateTimeFormat(locale === "ar" ? "ar-DZ" : locale, { day: "numeric", month: "long", year: "numeric" });

  if (!initial.enabled) return null;

  const load = (q: ReviewQuery, append = false) => {
    if (!append) setQuery(q);
    start(async () => {
      const r = await reviewsAction(slug, { ...q, limit: PAGE, offset: append ? items.length : 0 }, locale).catch(() => null);
      if (!r) return;
      setItems((cur) => (append ? [...cur, ...r.items] : r.items));
      setTotal(r.total);
    });
  };
  const openPhoto = (url: string) => {
    setPhoto(url);
    requestAnimationFrame(() => dialog.current?.showModal());
  };
  const chip = (active: boolean) =>
    `h-9 shrink-0 rounded-full px-4 text-[11px] font-semibold transition ${active ? "bg-ink text-paper" : "border border-line text-ink/80 hover:border-ink"}`;

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-10 md:px-6">
      <h2 id="reviews-title" className="label text-[13px]">{t("title")}</h2>

      {summary.count === 0 ? (
        <p className="mt-3 rounded-2xl bg-mist p-5 text-[13px] text-muted">{t("none")}</p>
      ) : (
        <>
          <div className="mt-4 grid gap-5 rounded-[var(--radius-card)] bg-mist p-5 sm:grid-cols-[auto_1fr] sm:gap-10">
            <div className="flex flex-col items-start gap-1">
              <p className="text-4xl font-semibold tabular-nums">{fmtNum(summary.average ?? 0)}</p>
              <Stars value={summary.average ?? 0} size={18} label={t("averageLabel", { average: summary.average ?? 0 })} />
              <p className="text-[11px] text-muted">{t("basedOn", { count: summary.count })}</p>
            </div>
            <ul className="space-y-1.5">
              {[5, 4, 3, 2, 1].map((s) => {
                const n = summary.distribution[s - 1] ?? 0;
                const active = query.rating === s;
                return (
                  <li key={s}>
                    <button
                      type="button"
                      disabled={n === 0}
                      onClick={() => load({ ...query, rating: active ? undefined : s })}
                      aria-pressed={active}
                      className={`flex w-full items-center gap-2 rounded-lg px-1 text-[11px] transition disabled:opacity-40 ${active ? "font-semibold" : ""}`}
                    >
                      <span className="w-14 shrink-0 text-start">{t("starsN", { count: s })}</span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper">
                        <span className="block h-full rounded-full bg-amber-500" style={{ width: `${summary.count ? (n / summary.count) * 100 : 0}%` }} />
                      </span>
                      <span className="w-6 shrink-0 text-end tabular-nums text-muted">{n}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
            <button type="button" className={chip(!query.photos && !query.rating)} onClick={() => load({ sort: query.sort })}>{t("all")}</button>
            {summary.withPhotos > 0 ? (
              <button type="button" className={chip(!!query.photos)} onClick={() => load({ ...query, photos: !query.photos })}>
                {t("withPhotos", { count: summary.withPhotos })}
              </button>
            ) : null}
            <label className="ms-auto shrink-0">
              <span className="sr-only">{t("sort")}</span>
              <select
                value={query.sort}
                onChange={(e) => load({ ...query, sort: e.target.value as ReviewQuery["sort"] })}
                className="h-9 rounded-full border border-line bg-paper px-3 text-[11px] font-semibold"
              >
                <option value="recent">{t("sortRecent")}</option>
                <option value="best">{t("sortBest")}</option>
                <option value="worst">{t("sortWorst")}</option>
              </select>
            </label>
          </div>

          <ul className={`mt-2 divide-y divide-line transition-opacity ${pending ? "opacity-50" : ""}`} aria-busy={pending}>
            {items.map((r) => (
              <li key={r.id} className="space-y-2 py-5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Stars value={r.rating} size={13} label={t("averageLabel", { average: r.rating })} />
                  <span className="text-[13px] font-semibold">{r.name}</span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">✓ {t("verified")}</span>
                </div>
                <p className="text-[11px] text-muted">
                  {date.format(new Date(r.createdAt))}
                  {r.size ? ` · ${t("size", { size: r.size })}` : ""}
                  {r.color ? ` · ${colorLabel(tc, r.color)}` : ""}
                </p>
                {r.body ? <p className="whitespace-pre-line text-[13px] leading-relaxed text-ink/85" dir="auto">{r.body}</p> : null}
                {r.photos.length ? (
                  <div className="flex gap-2">
                    {r.photos.map((p) => (
                      <button key={p} type="button" onClick={() => openPhoto(p)} className="relative size-20 overflow-hidden rounded-xl bg-mist" aria-label={t("openPhoto")}>
                        <Image src={p} alt="" fill sizes="80px" className="object-cover" />
                      </button>
                    ))}
                  </div>
                ) : null}
                {r.reply ? (
                  <div className="ms-3 rounded-xl border-s-2 border-ink bg-mist/60 px-3 py-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">{t("storeReply")}</p>
                    <p className="whitespace-pre-line text-[12px] leading-relaxed" dir="auto">{r.reply.text}</p>
                  </div>
                ) : null}
              </li>
            ))}
            {items.length === 0 && !pending ? <li className="py-6 text-center text-[12px] text-muted">{t("noMatch")}</li> : null}
          </ul>
          {items.length < total ? (
            <button type="button" disabled={pending} onClick={() => load(query, true)} className="mt-2 h-11 w-full rounded-full border border-ink text-[11px] font-bold uppercase tracking-wide transition hover:bg-ink hover:text-paper disabled:opacity-50">
              {t("more")}
            </button>
          ) : null}
        </>
      )}
      <p className="mt-3 text-[11px] text-muted">{t("verifiedNote")}</p>

      <dialog
        ref={dialog}
        onClose={() => setPhoto(null)}
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="m-auto max-h-[90svh] w-[min(640px,94vw)] overflow-hidden rounded-[24px] bg-paper p-0 backdrop:bg-black/70"
        aria-label={t("openPhoto")}
      >
        {photo ? (
          <div className="relative">
            <div className="relative aspect-square w-full">
              <Image src={photo} alt="" fill sizes="640px" className="object-contain" />
            </div>
            <button type="button" onClick={() => dialog.current?.close()} aria-label={t("close")} className="absolute end-3 top-3 grid size-9 place-items-center rounded-full bg-paper/90">
              <CloseIcon size={18} />
            </button>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}

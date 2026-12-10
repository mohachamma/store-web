"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { lookAction } from "@/app/[locale]/look-actions";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { Look, LookDetail, LookItem } from "@/lib/api/types";
import { cart } from "@/lib/cart";
import { colorLabel } from "@/lib/colors";
import { formatDZD } from "@/lib/format";
import { MAIN_PHOTO, lookPhotos, matchPhoto } from "@/lib/looks";
import { CloseIcon } from "./icons";
import { SizeGuide } from "./SizeGuide";

type Choice = { on: boolean; color: string | null; size: string | null };

const same = (a: string | null | undefined, b: string | null | undefined) => (a ?? "").toLowerCase() === (b ?? "").toLowerCase();
const colorsOf = (item: LookItem) =>
  item.variants.reduce<{ name: string; hex: string | null; inStock: boolean }[]>((list, v) => {
    if (!v.color) return list;
    const found = list.find((c) => same(c.name, v.color));
    if (found) found.inStock ||= v.stock > 0;
    else list.push({ name: v.color, hex: v.colorHex, inStock: v.stock > 0 });
    return list;
  }, []);
const variantsOf = (item: LookItem, color: string | null) => item.variants.filter((v) => !color || !v.color || same(v.color, color));

/**
 * First pick of a piece: the color worn in the photo on screen (else the first in stock), and its size when
 * there is only one.
 */
function initialPick(item: LookItem, worn: string | null): Choice {
  const colors = colorsOf(item);
  const color = colors.find((c) => same(c.name, worn) && c.inStock)?.name ?? colors.find((c) => c.inStock)?.name ?? colors[0]?.name ?? null;
  const sizes = variantsOf(item, color).filter((v) => v.stock > 0);
  return { on: item.variants.some((v) => v.stock > 0), color, size: sizes.length === 1 ? sizes[0]!.size : null };
}

/**
 * "Shop the look": every piece of an outfit with its color and size, the look price when every piece is
 * chosen (the owner's percent), normal prices as soon as one is left out. The API applies the same rule at checkout.
 */
export function LookSheet({ look, photoId, onPhoto, onClose }: { look: Look; photoId?: string; onPhoto?: (id: string) => void; onClose: () => void }) {
  const t = useTranslations("look");
  const tp = useTranslations("product");
  const tc = useTranslations("colors");
  const locale = useLocale() as Locale;
  const ref = useRef<HTMLDialogElement>(null);
  const [detail, setDetail] = useState<LookDetail | null | undefined>(undefined);
  const [picks, setPicks] = useState<Choice[]>([]);
  const [missing, setMissing] = useState<Set<number>>(new Set());
  const [added, setAdded] = useState(false);
  // The model photo in the header: the color version shown on the stage, then the one matching the chosen colors.
  const [photo, setPhoto] = useState(photoId ?? MAIN_PHOTO);
  const [seen, setSeen] = useState<string[]>(() => [photoId ?? MAIN_PHOTO]);
  const photos = lookPhotos(detail ?? look);

  useEffect(() => {
    ref.current?.showModal();
    let live = true;
    lookAction(look.id, locale)
      .then((d) => {
        if (!live) return;
        setDetail(d);
        // Start from the colors of the photo the customer was looking at (a color version), else those worn in the main photo.
        const shown = d ? lookPhotos(d).find((p) => p.id === (photoId ?? MAIN_PHOTO)) : undefined;
        setPicks(d ? d.items.map((item) => initialPick(item, shown?.colors.find((c) => c.slug === item.slug)?.color ?? item.lookColor)) : []);
      })
      .catch(() => live && setDetail(null));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the stage's photo only seeds the first pick
  }, [look.id, locale]);

  const set = (i: number, next: Partial<Choice>) => {
    setPicks((list) => list.map((p, k) => (k === i ? { ...p, ...next } : p)));
    if (next.size) setMissing((m) => new Set([...m].filter((k) => k !== i)));
  };

  /** Pick a piece's color; when a photo of the look shows the new combination, the header model swaps to it. */
  const pickColor = (i: number, color: string, size: string | null) => {
    const next = picks.map((p, k) => (k === i ? { ...p, color, size } : p));
    setPicks(next);
    const chosen = Object.fromEntries((detail?.items ?? []).map((item, k) => [item.slug, next[k]?.color ?? null]));
    const match = matchPhoto(photos, chosen, photo);
    if (match && match.id !== photo) {
      setPhoto(match.id);
      setSeen((s) => (s.includes(match.id) ? s : [...s, match.id]));
      onPhoto?.(match.id);
    }
  };

  const items = detail?.items ?? [];
  const chosen = items.map((item, i) => {
    const p = picks[i];
    const variant = p ? variantsOf(item, p.color).find((v) => v.size === p.size && v.stock > 0) ?? null : null;
    return { item, pick: p, variant, price: variant?.price ?? variantsOf(item, p?.color ?? null)[0]?.price ?? item.price };
  });
  const selected = chosen.filter((c) => c.pick?.on);
  const sum = selected.reduce((n, c) => n + c.price, 0);
  const percent = detail?.discountPercent ?? null;
  const whole = items.length >= 2 && selected.length === items.length;
  const off = percent && whole ? Math.floor((sum * percent) / 100) : 0;

  const addAll = () => {
    const lacking = chosen.flatMap((c, i) => (c.pick?.on && !c.variant ? [i] : []));
    if (lacking.length) {
      setMissing(new Set(lacking));
      return;
    }
    for (const c of selected) {
      cart.add({
        productId: c.item.id,
        variantId: c.variant!.id,
        slug: c.item.slug,
        name: c.item.name,
        image: c.item.colors.find((x) => same(x.name, c.variant!.color))?.image ?? c.item.image.url,
        size: c.variant!.size,
        color: c.variant!.color || undefined,
        price: c.variant!.price,
      });
    }
    if (detail && percent) cart.rememberLook({ id: detail.id, name: detail.name, percent, productIds: items.map((x) => x.id) });
    setAdded(true);
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      aria-label={detail?.name ?? look.name ?? t("title")}
      className="m-0 mt-auto max-h-[90svh] w-screen max-w-none overflow-hidden rounded-t-[28px] bg-paper p-0 text-ink shadow-2xl backdrop:bg-black/50 md:m-auto md:max-h-[85vh] md:w-[min(560px,92vw)] md:rounded-[28px]"
    >
      <div className="flex max-h-[90svh] flex-col md:max-h-[85vh]">
        <header className="flex items-center gap-3 border-b border-line px-4 py-3">
          <div className={`relative shrink-0 overflow-hidden rounded-xl bg-[#ededed] ${photos.length > 1 ? "h-24 w-16" : "h-16 w-12"}`}>
            {photos
              .filter((p) => seen.includes(p.id) || p.id === photo)
              .map((p) => (
                <Image
                  key={p.id}
                  src={p.url}
                  alt=""
                  fill
                  sizes="64px"
                  className={`object-contain object-bottom mix-blend-multiply transition-opacity duration-500 ease-out ${p.id === photo ? "opacity-100" : "opacity-0"}`}
                />
              ))}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="label truncate text-[13px]">{detail?.name ?? look.name ?? t("title")}</h2>
            {percent ? <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">{t("bundleOffer", { percent })}</p> : null}
          </div>
          <button type="button" onClick={() => ref.current?.close()} aria-label={t("close")} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-mist">
            <CloseIcon size={18} />
          </button>
        </header>

        {added ? (
          <div className="flex flex-col items-center gap-4 px-6 py-10 text-center">
            <p className="label text-[13px]">{t("added", { count: selected.length })}</p>
            {off > 0 ? <p className="text-[12px] text-emerald-700">{t("savedLine", { amount: formatDZD(off, locale) })}</p> : null}
            <div className="flex gap-3">
              <Link href="/cart" className="rounded-full bg-ink px-6 py-3 text-[11px] font-bold uppercase text-paper">{t("viewCart")}</Link>
              <button type="button" onClick={() => ref.current?.close()} className="rounded-full border border-line px-6 py-3 text-[11px] font-bold uppercase">{t("keepShopping")}</button>
            </div>
          </div>
        ) : detail === undefined ? (
          <div className="space-y-3 p-4" aria-busy>
            {[0, 1, 2].map((k) => <div key={k} className="h-24 animate-pulse rounded-2xl bg-mist" />)}
          </div>
        ) : detail === null || items.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted">{t("unavailable")}</p>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line/70 overflow-y-auto overscroll-contain px-4">
              {chosen.map(({ item, pick, variant, price }, i) => {
                const colors = colorsOf(item);
                const sizes = variantsOf(item, pick?.color ?? null);
                const soldOut = !item.variants.some((v) => v.stock > 0);
                const photo = item.colors.find((c) => same(c.name, pick?.color))?.image ?? item.image.url;
                return (
                  <li key={item.id} className={`flex gap-3 py-4 ${pick?.on ? "" : "opacity-55"}`}>
                    <label className="flex shrink-0 cursor-pointer items-start pt-1">
                      <input
                        type="checkbox"
                        checked={!!pick?.on}
                        disabled={soldOut}
                        onChange={(e) => set(i, { on: e.target.checked })}
                        className="size-5 accent-ink"
                        aria-label={t("include", { name: item.name })}
                      />
                    </label>
                    <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-mist">
                      <Image src={photo} alt={item.name} fill sizes="80px" className="object-contain p-1.5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={`/products/${item.slug}${pick?.color ? `?color=${encodeURIComponent(pick.color)}` : ""}`} className="label line-clamp-2 text-[12px] underline-offset-2 hover:underline">
                          {item.name}
                        </Link>
                        <span className="shrink-0 text-[12px] font-semibold">{formatDZD(price, locale)}</span>
                      </div>
                      {soldOut ? (
                        <p className="text-[11px] text-danger">{tp("soldOut")}</p>
                      ) : (
                        <>
                          {colors.length > 1 ? (
                            <div className="flex flex-wrap items-center gap-2" role="group" aria-label={tp("color")}>
                              {colors.map((c) => {
                                const sel = same(c.name, pick?.color);
                                return (
                                  <button
                                    key={c.name}
                                    type="button"
                                    onClick={() => {
                                      const keep = variantsOf(item, c.name).some((v) => v.size === pick?.size && v.stock > 0);
                                      pickColor(i, c.name, keep ? pick?.size ?? null : null);
                                    }}
                                    aria-pressed={sel}
                                    title={colorLabel(tc, c.name)}
                                    aria-label={colorLabel(tc, c.name)}
                                    className={`grid size-7 place-items-center rounded-full ${sel ? "ring-[1.5px] ring-ink ring-offset-1" : ""} ${c.inStock ? "" : "opacity-40"}`}
                                  >
                                    <span className="size-5 rounded-full border border-black/15" style={{ background: c.hex ?? "#d4d4d4" }} />
                                  </button>
                                );
                              })}
                            </div>
                          ) : null}
                          {item.sizeGuideId ? (
                            <SizeGuide
                              guideId={item.sizeGuideId}
                              sizes={sizes.map((v) => ({ size: v.size, stock: v.stock }))}
                              current={pick?.size ?? null}
                              onPick={(s) => set(i, { size: s, on: true })}
                              className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted underline underline-offset-2"
                            />
                          ) : null}
                          <div className="flex flex-wrap gap-1.5" role="group" aria-label={tp("size")}>
                            {sizes.map((v) => {
                              const out = v.stock <= 0;
                              const sel = v.size === pick?.size && !out;
                              return (
                                <button
                                  key={v.id}
                                  type="button"
                                  disabled={out}
                                  onClick={() => set(i, { size: v.size, on: true })}
                                  aria-pressed={sel}
                                  className={`grid h-9 min-w-9 place-items-center rounded-full px-2 text-[11px] font-semibold ${sel ? "border-[1.5px] border-ink" : "border border-line"} ${out ? "text-muted/60 line-through" : ""}`}
                                >
                                  {v.size}
                                </button>
                              );
                            })}
                          </div>
                          {missing.has(i) && pick?.on && !variant ? <p className="text-[11px] text-danger">{tp("selectSize")}</p> : null}
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            <footer className="space-y-2 border-t border-line px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3">
              {percent && !whole && items.length >= 2 ? <p className="text-[11px] text-muted">{t("pickAll", { percent })}</p> : null}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase text-muted">{off > 0 ? t("lookPrice") : t("total", { count: selected.length })}</p>
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <strong className="text-[15px]">{formatDZD(sum - off, locale)}</strong>
                    {off > 0 ? <s className="text-[11px] text-muted">{formatDZD(sum, locale)}</s> : null}
                  </p>
                  {off > 0 ? <p className="text-[11px] font-semibold text-emerald-700">{t("saved", { amount: formatDZD(off, locale) })}</p> : null}
                </div>
                <button
                  type="button"
                  onClick={addAll}
                  disabled={selected.length === 0}
                  className="h-11 shrink-0 rounded-full bg-ink px-6 text-[11px] font-bold uppercase tracking-wide text-paper transition hover:bg-ink/85 active:scale-[.98] disabled:bg-muted"
                >
                  {whole ? t("addLook") : t("addPieces", { count: selected.length })}
                </button>
              </div>
            </footer>
          </>
        )}
      </div>
    </dialog>
  );
}

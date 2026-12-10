"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { sizeGuideAction } from "@/app/[locale]/look-actions";
import type { Locale } from "@/i18n/routing";
import type { SizeGuide as Guide } from "@/lib/api/types";
import { convertValue, isLength, loadProfile, recommend, saveProfile, type BodyProfile, type FitPreference } from "@/lib/size-guide";
import { CloseIcon, RulerIcon } from "./icons";
import { RichText } from "./RichText";

type Tab = "table" | "finder" | "measure";
const FITS: FitPreference[] = ["fitted", "regular", "loose"];
const same = (a: string, b: string | null | undefined) => a.trim().toLowerCase() === (b ?? "").trim().toLowerCase();

/**
 * "Size guide" link next to the size chips. Opens a sheet (bottom sheet on phones, dialog on desktop) with the
 * measurement table, "find my size" from height + weight + fit, and how to measure. Picking the suggested size
 * selects it on the product.
 */
export function SizeGuide({
  guide: given,
  guideId,
  sizes,
  current,
  onPick,
  className,
}: {
  guide?: Guide | null;
  /** Loaded only when the sheet opens (look sheet). */
  guideId?: string | null;
  /** The sizes of the chosen color, with stock: the suggestion says when it is sold out. */
  sizes: { size: string; stock: number }[];
  current: string | null;
  onPick: (size: string) => void;
  className?: string;
}) {
  const t = useTranslations("sizeGuide");
  const [open, setOpen] = useState(false);
  if (!given && !guideId) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className ?? "inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink underline underline-offset-4"}>
        <RulerIcon size={15} /> {t("open")}
      </button>
      {open ? <GuideSheet given={given ?? null} guideId={guideId ?? null} sizes={sizes} current={current} onPick={onPick} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function GuideSheet({ given, guideId, sizes, current, onPick, onClose }: { given: Guide | null; guideId: string | null; sizes: { size: string; stock: number }[]; current: string | null; onPick: (size: string) => void; onClose: () => void }) {
  const t = useTranslations("sizeGuide");
  const locale = useLocale() as Locale;
  const ref = useRef<HTMLDialogElement>(null);
  const [guide, setGuide] = useState<Guide | null | undefined>(given ?? undefined);
  // The sheet only exists after a tap in the browser, so this browser's saved height/weight can be read right away.
  const [profile, setProfile] = useState<BodyProfile | null>(() => loadProfile());
  const [draft, setDraft] = useState<{ height: string; weight: string; fit: FitPreference }>(() => {
    const p = loadProfile();
    return p ? { height: String(p.height), weight: String(p.weight), fit: p.fit } : { height: "", weight: "", fit: "regular" };
  });
  const [tab, setTab] = useState<Tab>("table");
  const [unit, setUnit] = useState<"cm" | "in">(given?.unit ?? "cm");

  useEffect(() => {
    ref.current?.showModal();
    if (given || !guideId) return;
    let live = true;
    sizeGuideAction(guideId, locale)
      .then((g) => {
        if (!live) return;
        setGuide(g);
        if (g) setUnit(g.unit);
      })
      .catch(() => live && setGuide(null));
    return () => {
      live = false;
    };
  }, [given, guideId, locale]);

  const close = () => ref.current?.close();
  const rec = guide && profile ? recommend(guide, profile) : null;
  const suggested = rec?.kind === "size" ? rec.size : null;
  const offered = suggested ? sizes.find((s) => same(s.size, suggested)) : undefined;
  const hasLength = !!guide?.columns.some((c) => isLength(c.key));
  const tabs: Tab[] = guide ? (["table", ...(guide.hasFinder ? (["finder"] as const) : []), ...(guide.howToMeasure || guide.image ? (["measure"] as const) : [])] as Tab[]) : [];

  const updateDraft = (next: Partial<typeof draft>) => {
    const d = { ...draft, ...next };
    setDraft(d);
    const height = Number(d.height), weight = Number(d.weight);
    if (height >= 80 && height <= 230 && weight >= 10 && weight <= 250) {
      const p = { height, weight, fit: d.fit };
      setProfile(p);
      saveProfile(p);
    } else setProfile(null);
  };
  const pick = (size: string) => {
    onPick(size);
    close();
  };

  const suggestion = suggested ? (
    <div className="rounded-2xl bg-mist p-4">
      <p className="text-[11px] text-muted">{t("yourSize")}</p>
      <p className="mt-0.5 text-2xl font-semibold">{suggested}</p>
      {rec?.kind === "size" && rec.nearest ? <p className="mt-1 text-[11px] text-muted">{t("nearest")}</p> : null}
      {offered && offered.stock > 0 ? (
        <button type="button" onClick={() => pick(offered.size)} className="mt-3 h-10 rounded-full bg-ink px-5 text-[11px] font-bold uppercase tracking-wide text-paper">
          {t("choose", { size: offered.size })}
        </button>
      ) : (
        <p className="mt-2 text-[11px] text-danger">{offered ? t("soldOutInColor") : t("notOffered")}</p>
      )}
    </div>
  ) : null;

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && close()}
      aria-label={guide?.title ?? t("title")}
      className="m-0 mt-auto max-h-[88svh] w-screen max-w-none overflow-hidden rounded-t-[28px] bg-paper p-0 text-ink shadow-2xl backdrop:bg-black/50 md:m-auto md:max-h-[85vh] md:w-[min(620px,92vw)] md:rounded-[28px]"
    >
      <div className="flex max-h-[88svh] flex-col md:max-h-[85vh]">
        <header className="flex items-center gap-3 px-5 pb-2 pt-4">
          <RulerIcon size={20} />
          <h2 className="label min-w-0 flex-1 truncate text-[13px]">{guide?.title ?? t("title")}</h2>
          <button type="button" onClick={close} aria-label={t("close")} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-mist">
            <CloseIcon size={18} />
          </button>
        </header>
        {tabs.length > 1 ? (
          <div role="tablist" className="mx-5 mb-1 flex gap-1 rounded-full bg-mist p-1">
            {tabs.map((k) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`h-9 flex-1 rounded-full text-[11px] font-semibold transition ${tab === k ? "bg-paper shadow-sm" : "text-muted"}`}>
                {t(`tabs.${k}`)}
              </button>
            ))}
          </div>
        ) : null}

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-3">
          {guide === undefined ? (
            <div className="space-y-2" aria-busy>{[0, 1, 2, 3].map((k) => <div key={k} className="h-9 animate-pulse rounded-xl bg-mist" />)}</div>
          ) : guide === null ? (
            <p className="py-8 text-center text-sm text-muted">{t("unavailable")}</p>
          ) : tab === "table" ? (
            <div className="space-y-4">
              {guide.intro ? <p className="text-[12px] text-muted">{guide.intro}</p> : null}
              {suggested ? (
                <p className="text-[12px]">
                  {t("tableHint", { size: suggested })}{" "}
                  <button type="button" onClick={() => setTab("finder")} className="underline underline-offset-2">{t("change")}</button>
                </p>
              ) : guide.hasFinder ? (
                <button type="button" onClick={() => setTab("finder")} className="w-full rounded-2xl border border-line p-3 text-start text-[12px]">
                  <span className="font-semibold">{t("finderCta")}</span> <span className="text-muted">{t("finderCtaHint")}</span>
                </button>
              ) : null}
              {hasLength ? (
                <div className="flex justify-end">
                  <div className="flex rounded-full bg-mist p-0.5 text-[11px] font-semibold" role="group" aria-label={t("unit")}>
                    {(["cm", "in"] as const).map((u) => (
                      <button key={u} type="button" aria-pressed={unit === u} onClick={() => setUnit(u)} className={`rounded-full px-3 py-1 ${unit === u ? "bg-ink text-paper" : "text-muted"}`}>
                        {t(`units.${u}`)}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              <div className="-mx-5 overflow-x-auto px-5">
                <table className="w-full min-w-max border-separate border-spacing-0 text-center text-[12px]">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wide text-muted">
                      <th scope="col" className="sticky start-0 bg-paper px-3 py-2 text-start font-semibold">{t("size")}</th>
                      {guide.columns.map((c, i) => <th key={i} scope="col" className="px-3 py-2 font-semibold">{c.label}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {guide.rows.map((r) => {
                      const mine = !!suggested && same(r.size, suggested);
                      const chosen = !!current && same(r.size, current);
                      const bg = mine ? "bg-ink text-paper" : chosen ? "bg-mist" : "bg-paper";
                      return (
                        <tr key={r.size}>
                          <th scope="row" className={`sticky start-0 rounded-s-xl px-3 py-2.5 text-start font-semibold ${bg}`}>
                            {r.size}
                            {mine ? <span className="ms-1.5 text-[9px] font-bold uppercase opacity-80">{t("you")}</span> : null}
                          </th>
                          {guide.columns.map((c, i) => (
                            <td key={i} dir="ltr" className={`px-3 py-2.5 tabular-nums last:rounded-e-xl ${bg}`}>
                              {r.values[i] ? (isLength(c.key) ? convertValue(r.values[i]!, guide.unit, unit) : r.values[i]) : "—"}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {hasLength ? <p className="text-[10px] text-muted">{t(unit === "cm" ? "inCm" : "inInches")}</p> : null}
              {guide.fitNote ? <p className="rounded-2xl bg-mist p-3 text-[12px]">{guide.fitNote}</p> : null}
            </div>
          ) : tab === "finder" ? (
            <div className="space-y-5">
              <p className="text-[12px] text-muted">{t("finderIntro")}</p>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1.5 text-[11px] font-semibold">
                  {t("height")}
                  <span className="flex items-center rounded-xl border border-line px-3 focus-within:border-ink">
                    <input inputMode="numeric" value={draft.height} onChange={(e) => updateDraft({ height: e.target.value.replace(/[^\d]/g, "").slice(0, 3) })} placeholder="175" className="h-11 w-full bg-transparent text-[15px] font-normal outline-none" dir="ltr" />
                    <span className="text-[11px] text-muted">{t("units.cm")}</span>
                  </span>
                </label>
                <label className="space-y-1.5 text-[11px] font-semibold">
                  {t("weight")}
                  <span className="flex items-center rounded-xl border border-line px-3 focus-within:border-ink">
                    <input inputMode="numeric" value={draft.weight} onChange={(e) => updateDraft({ weight: e.target.value.replace(/[^\d]/g, "").slice(0, 3) })} placeholder="72" className="h-11 w-full bg-transparent text-[15px] font-normal outline-none" dir="ltr" />
                    <span className="text-[11px] text-muted">{t("kg")}</span>
                  </span>
                </label>
              </div>
              <fieldset className="space-y-2">
                <legend className="mb-2 text-[11px] font-semibold">{t("fit")}</legend>
                <div className="grid grid-cols-3 gap-2">
                  {FITS.map((f) => (
                    <button key={f} type="button" aria-pressed={draft.fit === f} onClick={() => updateDraft({ fit: f })} className={`rounded-2xl border px-2 py-2.5 text-[11px] font-semibold ${draft.fit === f ? "border-ink bg-ink text-paper" : "border-line"}`}>
                      {t(`fits.${f}`)}
                    </button>
                  ))}
                </div>
              </fieldset>
              {profile ? (suggestion ?? <p className="rounded-2xl bg-mist p-4 text-[12px]">{t("noMatch")}</p>) : <p className="text-[11px] text-muted">{t("enterBoth")}</p>}
              <p className="text-[10px] text-muted">{t("remembered")}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {guide.image ? (
                <div className="relative mx-auto aspect-square w-full max-w-xs overflow-hidden rounded-2xl bg-mist">
                  <Image src={guide.image} alt={t("diagram")} fill sizes="320px" className="object-contain p-3" />
                </div>
              ) : null}
              {guide.howToMeasure ? <RichText text={guide.howToMeasure} /> : null}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}

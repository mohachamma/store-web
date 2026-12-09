"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Look } from "@/lib/api/types";
import { ChevronIcon } from "./icons";
import { LookSheet } from "./LookSheet";

/**
 * Lookbook stage: the models stand side by side on one light-grey floor, the chosen one steps forward
 * (bigger, in front, full color) and the others wait behind, smaller and faded. Swipe or tap a model to bring
 * it forward; tap it again (or "Shop the look") to open its pieces.
 *
 * Photos look best with a transparent background or the same plain light grey (#EDEDED) as the stage:
 * the photo is blended into the floor (multiply) and its side edges fade out, so no card frame shows.
 */
export function LookStage({ title, looks }: { title: string; looks: Look[] }) {
  const t = useTranslations("look");
  const row = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<Look | null>(null);

  // The model closest to the middle of the stage is the one in front.
  const measure = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const mid = el.getBoundingClientRect().left + el.clientWidth / 2;
    let best = 0;
    let dist = Infinity;
    [...el.children].forEach((c, i) => {
      const r = c.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - mid);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    setActive(best);
  }, []);

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    measure();
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [measure]);

  const go = (i: number) => {
    const target = row.current?.children[Math.max(0, Math.min(looks.length - 1, i))] as HTMLElement | undefined;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", inline: "center", block: "nearest" });
  };

  if (!looks.length) return null;
  const current = looks[active] ?? looks[0]!;

  return (
    <section className="py-4" aria-roledescription="carousel" aria-label={title}>
      <div className="mx-auto mb-3 max-w-6xl px-4 md:px-6">
        <h2 className="label text-[12px]">{title}</h2>
      </div>
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="relative overflow-hidden rounded-[28px] bg-[#ededed]">
          <div
            ref={row}
            className="no-scrollbar flex snap-x snap-mandatory items-end overflow-x-auto px-[calc(50%-28vw)] pb-4 pt-6 md:px-[calc(50%-140px)]"
          >
            {looks.map((look, i) => {
              const on = i === active;
              const far = Math.abs(i - active);
              return (
                <button
                  key={look.id}
                  type="button"
                  onClick={() => (on ? setOpen(look) : go(i))}
                  aria-label={on ? (look.name ? t("openNamed", { name: look.name }) : t("open")) : look.name ?? look.image.alt}
                  aria-current={on ? "true" : undefined}
                  style={{ zIndex: 20 - far }}
                  className={`relative -mx-[12vw] aspect-[2/3] w-[56vw] shrink-0 snap-center origin-bottom transition-[transform,opacity,filter] duration-500 ease-[cubic-bezier(.2,.8,.2,1)] first:ms-0 last:me-0 md:-mx-[72px] md:w-[280px] ${
                    on ? "scale-100 opacity-100" : far === 1 ? "scale-[.74] opacity-60 saturate-50" : "scale-[.6] opacity-35 saturate-0"
                  }`}
                >
                  <Image
                    src={look.image.url}
                    alt={look.image.alt}
                    fill
                    priority={i < 2}
                    sizes="(min-width: 768px) 260px, 56vw"
                    className="object-contain object-bottom mix-blend-multiply [mask-image:linear-gradient(to_right,transparent,#000_14%,#000_86%,transparent)]"
                  />
                </button>
              );
            })}
          </div>
          {/* Soft floor shadow under the model in front. */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-3 mx-auto h-4 w-40 rounded-[50%] bg-black/10 blur-md" />
          <button type="button" onClick={() => go(active - 1)} disabled={active === 0} aria-label={t("previous")} className="absolute start-2 top-1/2 z-30 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-paper/90 shadow disabled:opacity-0 md:grid">
            <ChevronIcon size={18} className="rotate-180" />
          </button>
          <button type="button" onClick={() => go(active + 1)} disabled={active === looks.length - 1} aria-label={t("next")} className="absolute end-2 top-1/2 z-30 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-paper/90 shadow disabled:opacity-0 md:grid">
            <ChevronIcon size={18} />
          </button>
        </div>

        <div className="flex flex-col items-center gap-2 pt-4 text-center">
          {current.name ? <p className="label text-[18px] tracking-wide">{current.name}</p> : null}
          {current.discountPercent ? <p className="text-[11px] font-semibold text-emerald-700">{t("bundleOffer", { percent: current.discountPercent })}</p> : null}
          <button type="button" onClick={() => setOpen(current)} className="mt-1 h-11 rounded-full bg-ink px-7 text-[11px] font-bold uppercase tracking-wide text-paper transition hover:bg-ink/85 active:scale-[.98]">
            {t("title")}
          </button>
          {looks.length > 1 ? (
            <div className="flex gap-1.5 pt-1" aria-hidden>
              {looks.map((l, i) => (
                <span key={l.id} className={`h-1.5 rounded-full transition-all ${i === active ? "w-5 bg-ink" : "w-1.5 bg-line"}`} />
              ))}
            </div>
          ) : null}
        </div>
      </div>
      {open ? <LookSheet look={open} onClose={() => setOpen(null)} /> : null}
    </section>
  );
}

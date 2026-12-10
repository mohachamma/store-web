"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Look } from "@/lib/api/types";
import { colorLabel } from "@/lib/colors";
import { type LookPhoto, MAIN_PHOTO, lookPhotos } from "@/lib/looks";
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
  const tc = useTranslations("colors");
  const row = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<Look | null>(null);
  // The color version shown for each look (main photo by default), and every photo already shown once:
  // those stay in the page so switching back crossfades at once instead of loading again.
  const [photoOf, setPhotoOf] = useState<Record<string, string>>({});
  const [seen, setSeen] = useState<Set<string>>(() => new Set());
  const showPhoto = useCallback((lookId: string, photoId: string) => {
    setPhotoOf((m) => (m[lookId] === photoId ? m : { ...m, [lookId]: photoId }));
    setSeen((s) => (s.has(`${lookId}:${photoId}`) ? s : new Set(s).add(`${lookId}:${photoId}`)));
  }, []);

  const animating = useRef(0);

  // Every frame of a swipe, each model takes its size, fade, color and depth from its exact distance to the
  // middle (in "model steps", fractional), so the front model hands over smoothly instead of jumping.
  const paint = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const kids = [...el.children] as HTMLElement[];
    if (!kids.length) return;
    const mid = el.getBoundingClientRect().left + el.clientWidth / 2;
    const centers = kids.map((c) => {
      const r = c.getBoundingClientRect();
      return r.left + r.width / 2;
    });
    const step = kids.length > 1 ? Math.abs(centers[1]! - centers[0]!) || 1 : 1;
    let best = 0;
    kids.forEach((c, i) => {
      const d = Math.min(Math.abs(centers[i]! - mid) / step, 3);
      if (Math.abs(centers[i]! - mid) < Math.abs(centers[best]! - mid)) best = i;
      const near = Math.min(d, 1); // 0 → 1 for the first step away
      const far = Math.max(0, Math.min(d - 1, 1)); // 0 → 1 for the second step
      const ease = (x: number) => x * x * (3 - 2 * x); // smoothstep: soft start and soft landing
      const scale = 1 - 0.26 * ease(near) - 0.14 * ease(far);
      const opacity = 1 - 0.4 * ease(near) - 0.25 * ease(far);
      const sat = 1 - 0.5 * ease(near) - 0.5 * ease(far);
      const blur = 1.2 * ease(near) + 0.8 * ease(far); // a touch of depth of field behind the front model
      c.style.transform = `scale(${scale.toFixed(4)})`;
      c.style.opacity = opacity.toFixed(3);
      c.style.filter = `saturate(${sat.toFixed(3)}) blur(${blur.toFixed(2)}px)`;
      c.style.zIndex = String(100 - Math.round(d * 10));
    });
    setActive((a) => (a === best ? a : best));
  }, []);

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paint);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    const resize = new ResizeObserver(onScroll);
    resize.observe(el);
    paint();
    return () => {
      el.removeEventListener("scroll", onScroll);
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [paint]);

  // Arrows / tap on a side model: glide there with our own easing (the snap is paused during the glide so it
  // cannot fight it, then put back so a swipe still lands exactly on a model).
  const go = (i: number) => {
    const el = row.current;
    const target = el?.children[Math.max(0, Math.min(looks.length - 1, i))] as HTMLElement | undefined;
    if (!el || !target) return;
    const to = el.scrollLeft + (target.getBoundingClientRect().left + target.offsetWidth / 2) - (el.getBoundingClientRect().left + el.clientWidth / 2);
    const from = el.scrollLeft;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(to - from) < 1) {
      el.scrollLeft = to;
      return;
    }
    cancelAnimationFrame(animating.current);
    const duration = 650;
    let start = -1; // set from the first frame's timestamp
    const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    el.style.scrollSnapType = "none";
    const tick = (now: number) => {
      if (start < 0) start = now;
      const k = Math.min(1, (now - start) / duration);
      el.scrollLeft = from + (to - from) * easeInOut(k);
      if (k < 1) animating.current = requestAnimationFrame(tick);
      else el.style.scrollSnapType = "";
    };
    animating.current = requestAnimationFrame(tick);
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
              const chosen = photoOf[look.id] ?? MAIN_PHOTO;
              const photos = lookPhotos(look).filter((p) => p.id === chosen || p.id === MAIN_PHOTO || seen.has(`${look.id}:${p.id}`));
              return (
                <button
                  key={look.id}
                  type="button"
                  onClick={() => (on ? setOpen(look) : go(i))}
                  aria-label={on ? (look.name ? t("openNamed", { name: look.name }) : t("open")) : look.name ?? look.image.alt}
                  aria-current={on ? "true" : undefined}
                  className="relative -mx-[12vw] aspect-[2/3] w-[56vw] shrink-0 snap-center origin-bottom will-change-transform first:ms-0 last:me-0 md:-mx-[72px] md:w-[280px]"
                >
                  {photos.map((p) => (
                    <Image
                      key={p.id}
                      src={p.url}
                      alt={p.id === chosen ? look.image.alt : ""}
                      fill
                      priority={i < 2 && p.id === MAIN_PHOTO}
                      sizes="(min-width: 768px) 260px, 56vw"
                      className={`object-contain object-bottom mix-blend-multiply transition-opacity duration-500 ease-out [mask-image:linear-gradient(to_right,transparent,#000_14%,#000_86%,transparent)] ${p.id === chosen ? "opacity-100" : "opacity-0"}`}
                    />
                  ))}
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
          <div key={current.id} className="flex min-h-[44px] flex-col items-center gap-1 animate-[look-caption_.45s_cubic-bezier(.2,.8,.2,1)_both]">
          {current.name ? <p className="label text-[18px] tracking-wide">{current.name}</p> : null}
          {current.discountPercent ? <p className="text-[11px] font-semibold text-emerald-700">{t("bundleOffer", { percent: current.discountPercent })}</p> : null}
          </div>
          <PhotoSwatches look={current} chosen={photoOf[current.id] ?? MAIN_PHOTO} onPick={(id) => showPhoto(current.id, id)} label={t("colorVersions")} nameOf={(c) => colorLabel(tc, c)} />
          <button type="button" onClick={() => setOpen(current)} className="mt-1 h-11 rounded-full bg-ink px-7 text-[11px] font-bold uppercase tracking-wide text-paper transition hover:bg-ink/85 active:scale-[.98]">
            {t("title")}
          </button>
          {looks.length > 1 ? (
            <div className="flex gap-1.5 pt-1" aria-hidden>
              {looks.map((l, i) => (
                <span key={l.id} className={`h-1.5 rounded-full transition-all duration-500 ${i === active ? "w-5 bg-ink" : "w-1.5 bg-line"}`} />
              ))}
            </div>
          ) : null}
        </div>
      </div>
      {open ? <LookSheet look={open} photoId={photoOf[open.id]} onPhoto={(id) => showPhoto(open.id, id)} onClose={() => setOpen(null)} /> : null}
    </section>
  );
}

/** One round swatch per photo of the look (main + color versions), each split into the colors of its pieces. */
function PhotoSwatches({ look, chosen, onPick, label, nameOf }: { look: Look; chosen: string; onPick: (id: string) => void; label: string; nameOf: (color: string) => string }) {
  const photos = lookPhotos(look);
  if (photos.length < 2) return null;
  const fill = (p: LookPhoto) => {
    const hexes = [...new Set(p.colors.map((c) => c.hex ?? "#d4d4d4"))];
    if (hexes.length <= 1) return hexes[0] ?? "#d4d4d4";
    const step = 100 / hexes.length;
    return `linear-gradient(135deg, ${hexes.map((h, k) => `${h} ${k * step}% ${(k + 1) * step}%`).join(", ")})`;
  };
  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1" role="group" aria-label={label}>
      {photos.map((p, n) => {
        const sel = p.id === chosen;
        const name = [...new Set(p.colors.map((c) => nameOf(c.color)))].join(" · ") || `${n + 1}`;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onPick(p.id)}
            aria-pressed={sel}
            aria-label={name}
            title={name}
            className={`grid size-8 place-items-center rounded-full transition ${sel ? "ring-[1.5px] ring-ink ring-offset-2 ring-offset-paper" : "hover:scale-110"}`}
          >
            <span className="size-6 rounded-full border border-black/15" style={{ background: fill(p) }} />
          </button>
        );
      })}
    </div>
  );
}

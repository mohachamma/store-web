"use client";

import { FadeImage } from "./FadeImage";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { Look } from "@/lib/api/types";
import { LookSheet } from "./LookSheet";

/** Outfit photo; tapping it opens the "shop the look" sheet with every piece. */
export function LookCard({ look, priority = false }: { look: Look; priority?: boolean }) {
  const t = useTranslations("look");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={look.name ? t("openNamed", { name: look.name }) : t("open")}
        className="relative block aspect-[0.64] w-[40vw] max-w-[190px] shrink-0 snap-start overflow-hidden rounded-[22px] bg-mist text-start shadow-[0_10px_30px_-12px_rgba(0,0,0,.35)] transition-transform duration-200 ease-out active:scale-[.96] md:w-[190px]"
      >
        {/* The whole model, never cropped: look photos are tall cut-outs, so they stand on the card's floor
            above the name bar (blended like the home look stage when the photo has a light background). */}
        <span className="absolute inset-x-1 bottom-9 top-2">
          <FadeImage
            src={look.image.url}
            alt={look.image.alt}
            fill
            priority={priority}
            sizes="190px"
            className="object-contain object-bottom mix-blend-multiply transition duration-500 hover:scale-[1.03]"
          />
        </span>
        {look.discountPercent ? (
          <span dir="ltr" className="absolute start-2.5 top-2.5 rounded-full bg-ink px-2 py-1 text-[10px] font-bold text-paper">-{look.discountPercent}%</span>
        ) : null}
        <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/55 to-transparent px-3 pb-2.5 pt-8 text-paper">
          <span className="truncate text-[11px] font-semibold">{look.name ?? ""}</span>
          <span className="shrink-0 rounded-full bg-paper/90 px-2 py-0.5 text-[9px] font-bold uppercase text-ink">{t("shop")}</span>
        </span>
      </button>
      {open ? <LookSheet look={look} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

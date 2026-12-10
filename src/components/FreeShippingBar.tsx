"use client";

import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { formatDZD } from "@/lib/format";
import { TruckIcon } from "./icons";

/**
 * "X DA more for free delivery" with a line that fills up, from the free-delivery threshold the owner set
 * in the dashboard (Settings → Shipping). Same rule as the API: the cart subtotal before discounts.
 * Hidden when the store has no threshold.
 */
export function FreeShippingBar({ over, subtotal, className = "" }: { over: number | null; subtotal: number; className?: string }) {
  const t = useTranslations("freeShipping");
  const locale = useLocale() as Locale;
  if (over === null || over <= 0 || subtotal <= 0) return null;
  const left = Math.max(0, over - subtotal);
  const done = left === 0;
  const pct = Math.min(100, Math.round((subtotal / over) * 100));
  return (
    <div className={className} role="status" aria-live="polite">
      <p className={`flex items-center gap-2 text-[12px] ${done ? "font-semibold text-emerald-700" : ""}`}>
        <TruckIcon size={16} className="shrink-0" />
        <span>
          {done
            ? t("done")
            : t.rich("left", { amount: formatDZD(left, locale), b: (c) => <strong className="font-semibold">{c}</strong> })}
        </span>
      </p>
      <div
        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-mist"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={t("label")}
      >
        <div className={`h-full rounded-full transition-[width] duration-500 ease-out ${done ? "bg-emerald-600" : "bg-ink"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

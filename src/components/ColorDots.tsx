"use client";

import { useTranslations } from "next-intl";
import { colorLabel } from "@/lib/colors";

type Dot = { name: string; hex: string | null };

/**
 * Round color dots under a product card's price (up to `max`, then "+n"). Colors are chosen in the dashboard.
 * With `onPick`, each dot is a button (tap = show that color's photo on the card); `active` rings the chosen one.
 */
export function ColorDots({
  colors,
  max = 5,
  active = null,
  onPick,
}: {
  colors: Dot[];
  max?: number;
  active?: string | null;
  onPick?: (name: string) => void;
}) {
  const t = useTranslations("colors");
  if (!colors || colors.length === 0) return null;
  const shown = colors.slice(0, max);
  const dot = (c: Dot, on: boolean) => (
    <span
      className={`block size-3.5 rounded-full border border-black/15 ${on ? "ring-1 ring-ink ring-offset-2 ring-offset-paper" : ""}`}
      style={{ background: c.hex ?? "#d4d4d4" }}
    />
  );
  return (
    <ul className={`flex items-center ${onPick ? "-ms-1.5 gap-0" : "gap-1.5 pt-1"}`} aria-label={onPick ? undefined : colors.map((c) => colorLabel(t, c.name)).join(", ")}>
      {shown.map((c) => (
        <li key={c.name} title={colorLabel(t, c.name)}>
          {onPick ? (
            <button
              type="button"
              aria-label={colorLabel(t, c.name)}
              aria-pressed={active === c.name}
              onClick={() => onPick(c.name)}
              className="grid size-7 place-items-center rounded-full"
            >
              {dot(c, active === c.name)}
            </button>
          ) : (
            dot(c, false)
          )}
        </li>
      ))}
      {colors.length > max ? <li className={`text-[10px] text-muted ${onPick ? "ms-1" : ""}`}>+{colors.length - max}</li> : null}
    </ul>
  );
}

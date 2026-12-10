import type { SizeGuide } from "@/lib/api/types";

export type FitPreference = "fitted" | "regular" | "loose";
export interface BodyProfile { height: number; weight: number; fit: FitPreference }
export type Recommendation =
  | { kind: "size"; size: string; /** The person is a little outside every range: the nearest size is suggested. */ nearest: boolean }
  | { kind: "none" };

/** Columns measured in length units (converted between cm and inches); sizes, ages and EU/UK/US numbers are not. */
const LENGTH_KEYS = new Set(["chest", "waist", "hips", "length", "shoulders", "sleeve", "inseam", "thigh", "foot", "height"]);
export const isLength = (key: string) => LENGTH_KEYS.has(key);

/** "96-100" in cm → "37.8-39.4" in inches (and back). Text that is not a number is kept. */
export function convertValue(value: string, from: "cm" | "in", to: "cm" | "in"): string {
  if (from === to) return value;
  return value.replace(/\d+(?:[.,]\d+)?/g, (n) => {
    const x = Number(n.replace(",", "."));
    return to === "in" ? String(Math.round((x / 2.54) * 10) / 10) : String(Math.round(x * 2.54));
  });
}

/** How far a value is outside [min, max], in "range widths" (0 inside); null when the row has no range for it. */
function gap(v: number, min: number | null, max: number | null): number | null {
  if (min === null && max === null) return null;
  const lo = min ?? max!, hi = max ?? min!;
  const width = Math.max(hi - lo, 5);
  return v < lo ? (lo - v) / width : v > hi ? (v - hi) / width : 0;
}
/** Where a value sits inside [min, max]: 0 = bottom, 1 = top. */
function position(v: number, min: number | null, max: number | null): number | null {
  if (min === null || max === null || max <= min) return null;
  return Math.min(1, Math.max(0, (v - min) / (max - min)));
}

/**
 * The size for a height (cm), weight (kg) and fit preference, from the guide's per-size ranges.
 * The closest row wins (height and weight weigh the same; weight a little more for tops is not worth guessing).
 * A "fitted" preference goes one size down when the person is in the lower half of that size, "loose" one up
 * when in the upper half: someone right in the middle of a size keeps it whatever they prefer.
 */
export function recommend(guide: SizeGuide, body: BodyProfile): Recommendation {
  const rows = guide.rows.map((r, i) => ({ r, i })).filter(({ r }) => r.fit);
  if (rows.length === 0) return { kind: "none" };
  let best: { i: number; score: number } | null = null;
  for (const { r, i } of rows) {
    const f = r.fit!;
    const parts = [gap(body.height, f.heightMin, f.heightMax), gap(body.weight, f.weightMin, f.weightMax)].filter((x): x is number => x !== null);
    if (parts.length === 0) continue;
    const score = parts.reduce((a, b) => a + b, 0) / parts.length;
    if (!best || score < best.score - 1e-9) best = { i, score };
  }
  if (!best) return { kind: "none" };
  if (best.score > 1.5) return { kind: "none" }; // far outside every size: better to say so than to guess
  let index = rows.findIndex((x) => x.i === best.i);
  const f = rows[index]!.r.fit!;
  const ps = [position(body.height, f.heightMin, f.heightMax), position(body.weight, f.weightMin, f.weightMax)].filter((x): x is number => x !== null);
  const p = ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 0.5;
  if (best.score === 0) {
    if (body.fit === "fitted" && p < 0.5 && index > 0) index--;
    if (body.fit === "loose" && p > 0.5 && index < rows.length - 1) index++;
  }
  return { kind: "size", size: rows[index]!.r.size, nearest: best.score > 0 };
}

const KEY = "size-profile";
/** The visitor's height/weight/fit, kept in this browser only so the next product is one tap away. */
export function loadProfile(): BodyProfile | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as BodyProfile | null;
    return v && Number.isFinite(v.height) && Number.isFinite(v.weight) ? v : null;
  } catch {
    return null;
  }
}
export function saveProfile(p: BodyProfile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // private mode: the finder still works, it just does not remember
  }
}

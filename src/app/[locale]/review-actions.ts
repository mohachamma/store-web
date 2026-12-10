"use server";

import type { Locale } from "@/i18n/routing";
import { api } from "@/lib/api";
import type { ReviewQuery } from "@/lib/api/types";

/** More reviews / another filter for the product page (the browser never talks to the API directly). */
export async function reviewsAction(slug: string, query: ReviewQuery, locale: Locale) {
  return api.getReviews(slug, { ...query, limit: Math.min(query.limit ?? 6, 20) }, locale);
}

export type SubmitReviewResult = "pending" | "published" | "not_delivered" | "already_reviewed" | "invalid_name" | "invalid_photo" | "error";

/** Sends the customer's review of one piece of a delivered order (photos already resized in the browser). */
export async function submitReviewAction(orderNumber: number, token: string, form: FormData): Promise<SubmitReviewResult> {
  if (!Number.isInteger(orderNumber) || !/^[0-9a-f-]{36}$/i.test(token)) return "error";
  const out = new FormData();
  for (const k of ["orderItemId", "rating", "name", "body", "locale"]) {
    const v = form.get(k);
    if (typeof v === "string") out.append(k, v);
  }
  for (const f of form.getAll("photos").slice(0, 3)) if (f instanceof File && f.size > 0) out.append("photos", f);
  try {
    const r = await api.submitReview(orderNumber, token, out);
    if (r.ok) return r.value.status;
    if (r.code === "not_delivered" || r.code === "already_reviewed" || r.code === "invalid_name") return r.code;
    if (r.code === "invalid_photo" || r.code === "photo_too_large" || r.code === "too_many_photos") return "invalid_photo";
    return "error";
  } catch {
    return "error";
  }
}

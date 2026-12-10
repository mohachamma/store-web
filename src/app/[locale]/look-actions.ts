"use server";

import type { Locale } from "@/i18n/routing";
import { api } from "@/lib/api";

/** A look with its pieces for the "shop the look" sheet (the browser never talks to the API directly). */
export async function lookAction(id: string, locale: Locale) {
  return api.getLook(id, locale);
}

/** A size guide for a piece of the look sheet (loaded only when the customer opens it). */
export async function sizeGuideAction(id: string, locale: Locale) {
  return api.getSizeGuide(id, locale);
}

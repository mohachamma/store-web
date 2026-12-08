"use server";

import type { Locale } from "@/i18n/routing";
import { api } from "@/lib/api";

/** A look with its pieces for the "shop the look" sheet (the browser never talks to the API directly). */
export async function lookAction(id: string, locale: Locale) {
  return api.getLook(id, locale);
}

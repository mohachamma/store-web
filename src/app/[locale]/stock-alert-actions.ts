"use server";

import type { Locale } from "@/i18n/routing";
import { api } from "@/lib/api";

export type StockAlertResult = "ok" | "invalid_phone" | "in_stock" | "too_many" | "error";

/** "Tell me when it is back": sends the customer's WhatsApp number for one sold-out size to the API. */
export async function stockAlertAction(variantId: string, phone: string, locale: Locale): Promise<StockAlertResult> {
  if (!/^[\w-]{1,64}$/.test(variantId) || phone.trim().length < 9 || phone.length > 20) return "invalid_phone";
  try {
    const r = await api.requestStockAlert({ variantId, phone: phone.trim(), locale });
    if (r.ok) return "ok";
    if (r.code === "invalid_phone" || r.code === "validation_error") return "invalid_phone";
    if (r.code === "in_stock") return "in_stock";
    if (r.code === "rate_limited") return "too_many";
    return "error";
  } catch {
    return "error";
  }
}

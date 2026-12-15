"use server";

import { api } from "@/lib/api";

export type TrackResult = { ok: true; orderNumber: number; token: string } | { ok: false; error: "not_found" | "invalid_phone" | "too_many" | "error" };

/** "Track my order": order number + the phone used at checkout → the order page link. */
export async function trackOrderAction(orderNumber: number, phone: string): Promise<TrackResult> {
  if (!Number.isInteger(orderNumber) || orderNumber <= 0 || orderNumber > 1e9) return { ok: false, error: "not_found" };
  const p = phone.trim();
  if (p.length < 9 || p.length > 20) return { ok: false, error: "invalid_phone" };
  try {
    const r = await api.lookupOrder(orderNumber, p);
    if (r.ok) return { ok: true, orderNumber: r.value.orderNumber, token: r.value.token };
    if (r.code === "invalid_phone" || r.code === "validation_error") return { ok: false, error: "invalid_phone" };
    if (r.code === "rate_limited") return { ok: false, error: "too_many" };
    if (r.code === "order_not_found") return { ok: false, error: "not_found" };
    return { ok: false, error: "error" };
  } catch {
    return { ok: false, error: "error" };
  }
}

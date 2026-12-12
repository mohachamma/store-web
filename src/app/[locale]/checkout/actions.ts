"use server";

import { headers } from "next/headers";
import type { Locale } from "@/i18n/routing";
import { api } from "@/lib/api";
import { getSessionToken } from "@/lib/session";
import type { CreateOrderBody, QuoteInput } from "@/lib/api/types";

// Thin server-side wrappers: the browser never talks to the API directly, and prices are always computed by the API.
export async function communesAction(wilayaCode: number, locale: Locale) {
  return api.getCommunes(wilayaCode, locale);
}

export async function quoteAction(input: QuoteInput) {
  return api.quote(input);
}

/** `attemptKey`: made once per checkout attempt in the browser, so a double tap or a retry never creates two orders. */
export async function placeOrderAction(body: CreateOrderBody, attemptKey?: string) {
  // A signed-in customer's order is linked to their account (history); guests order exactly as before.
  // The visitor's address (as the hosting platform saw it) lets the API spot several numbers ordering from one connection; it keeps only a one-way fingerprint.
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  // The browser's user agent only helps the ad platforms match the purchase; the API keeps it only with the visitor's consent (adMatch).
  const key = attemptKey && /^[A-Za-z0-9_-]{8,100}$/.test(attemptKey) ? attemptKey : undefined;
  return api.createOrder(body, await getSessionToken(), { ip, ua: body.adMatch?.consent ? h.get("user-agent") : null }, key);
}

/** Name and phone saved in the customer's account, to pre-fill checkout. Null for guests. */
export async function checkoutProfileAction() {
  const token = await getSessionToken();
  const me = token ? await api.getMe(token) : null;
  return me ? { name: me.name ?? "", phone: me.phone ?? "" } : null;
}

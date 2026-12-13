/**
 * Visit statistics for the owner's dashboard (Marketing → Visitors). No cookies and nothing stored in the browser:
 * each event goes to our own server (/api/visit), which forwards it to the API with the visitor's address and browser
 * name; the API turns those into a one-way code that changes every day and keeps only counters.
 */
import { fromSearch } from "./attribution";

export type VisitEvent =
  | { type: "view" }
  | { type: "product"; productId: string }
  | { type: "cart"; productId: string }
  | { type: "checkout" }
  | { type: "search"; query: string };

export function countVisit(e: VisitEvent) {
  if (typeof window === "undefined") return;
  try {
    const locale = document.documentElement.lang;
    const body: Record<string, unknown> = { ...e, locale: ["ar", "fr", "en"].includes(locale) ? locale : "ar" };
    if (e.type === "view") {
      body.path = location.pathname;
      const src = fromSearch(location.search)?.source;
      if (src) body.source = src.slice(0, 100);
      if (document.referrer) body.referrer = document.referrer.split(/[?#]/)[0]!.slice(0, 500);
    }
    const data = JSON.stringify(body);
    // text/plain keeps it a "simple" request; sendBeacon survives leaving the page.
    if (!navigator.sendBeacon?.("/api/visit", new Blob([data], { type: "text/plain" }))) {
      void fetch("/api/visit", { method: "POST", body: data, keepalive: true, headers: { "content-type": "text/plain" } }).catch(() => {});
    }
  } catch {
    /* statistics never break the page */
  }
}

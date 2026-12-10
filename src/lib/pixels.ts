/**
 * Facebook (Meta) and TikTok pixels in the browser. The pixels only exist on the page once they were loaded
 * (after the visitor agreed, when the owner asks for consent), so every helper here silently does nothing before.
 * The purchase itself is also sent by the API from the server (Conversions API / Events API) with the same
 * event id, so the platforms count it once.
 */
type Fn = (...args: unknown[]) => void;
type W = Window & { fbq?: Fn; ttq?: { track: Fn; page: Fn } };

const CONSENT = "ad_consent";
const CLICKS = "store.adclicks";
const CLICK_MAX_AGE = 7 * 24 * 3600 * 1000;

/** "yes" / "no" once the visitor answered the cookie bar, null before. */
export function readConsent(): "yes" | "no" | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(/(?:^|; )ad_consent=(yes|no)/);
  return m ? (m[1] as "yes" | "no") : null;
}
export function writeConsent(v: "yes" | "no") {
  document.cookie = `${CONSENT}=${v}; Max-Age=${180 * 24 * 3600}; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
}

export interface PixelIds { meta: string | null; tiktok: string | null }

/** Adds the official base code of each pixel once (ids are checked: digits for Meta, letters/digits for TikTok). */
export function loadPixels(ids: PixelIds) {
  const w = window as W;
  if (ids.meta && /^\d{5,20}$/.test(ids.meta) && !w.fbq) {
    /* eslint-disable */
    // Meta Pixel base code (connect.facebook.net/en_US/fbevents.js).
    (function (f: any, b: Document, e: string, v: string) {
      if (f.fbq) return;
      const n: any = (f.fbq = function (...a: unknown[]) {
        n.callMethod ? n.callMethod(...a) : n.queue.push(a);
      });
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = "2.0";
      n.queue = [];
      const t = b.createElement(e) as HTMLScriptElement;
      t.async = true;
      t.src = v;
      b.head.appendChild(t);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    /* eslint-enable */
    w.fbq!("init", ids.meta);
    w.fbq!("track", "PageView");
  }
  if (ids.tiktok && /^[A-Z0-9]{10,30}$/.test(ids.tiktok) && !w.ttq) {
    /* eslint-disable */
    // TikTok Pixel base code (analytics.tiktok.com/i18n/pixel/events.js).
    (function (w: any, d: Document, t: string, id: string) {
      w.TiktokAnalyticsObject = t;
      const ttq: any = (w[t] = w[t] || []);
      ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie", "holdConsent", "revokeConsent", "grantConsent"];
      ttq.setAndDefer = function (o: any, m: string) {
        o[m] = function (...a: unknown[]) {
          o.push([m, ...a]);
        };
      };
      for (const m of ttq.methods) ttq.setAndDefer(ttq, m);
      ttq.instance = function (k: string) {
        const e = ttq._i[k] || [];
        for (const m of ttq.methods) ttq.setAndDefer(e, m);
        return e;
      };
      ttq.load = function (e: string, n?: object) {
        const r = "https://analytics.tiktok.com/i18n/pixel/events.js";
        ttq._i = ttq._i || {};
        ttq._i[e] = [];
        ttq._i[e]._u = r;
        ttq._t = ttq._t || {};
        ttq._t[e] = +new Date();
        ttq._o = ttq._o || {};
        ttq._o[e] = n || {};
        const s = d.createElement("script");
        s.async = true;
        s.src = `${r}?sdkid=${e}&lib=${t}`;
        d.head.appendChild(s);
      };
      ttq.load(id);
      ttq.page();
    })(window, document, "ttq", ids.tiktok);
    /* eslint-enable */
  }
  flush();
}

function flush() {
  for (const [e, items, opts] of pending.splice(0)) track(e, items, opts);
}

/** A page change inside the app (the first page view is sent by the base code). */
export function trackPageView() {
  const w = window as W;
  w.fbq?.("track", "PageView");
  w.ttq?.page();
}

export interface TrackItem { id: string; name?: string; price: number; quantity: number }
type EventName = "ViewContent" | "AddToCart" | "InitiateCheckout" | "Purchase";
const TIKTOK_NAME: Record<EventName, string> = { ViewContent: "ViewContent", AddToCart: "AddToCart", InitiateCheckout: "InitiateCheckout", Purchase: "CompletePayment" };

// Events of this page that happened before the pixels loaded (the product page's view on landing, for example).
const pending: [EventName, TrackItem[], { value?: number; eventId?: string }][] = [];

/** One shopping event to both pixels (DZD, product ids). `eventId` lets the platforms merge it with the server's copy. */
export function track(event: EventName, items: TrackItem[], opts: { value?: number; eventId?: string } = {}) {
  const w = window as W;
  if (!w.fbq && !w.ttq) {
    if (pending.length < 10) pending.push([event, items, opts]);
    return;
  }
  const value = opts.value ?? items.reduce((s, i) => s + i.price * i.quantity, 0);
  w.fbq?.(
    "track",
    event,
    { content_ids: items.map((i) => i.id), content_type: "product", contents: items.map((i) => ({ id: i.id, quantity: i.quantity })), num_items: items.reduce((s, i) => s + i.quantity, 0), value, currency: "DZD" },
    opts.eventId ? { eventID: opts.eventId } : undefined,
  );
  w.ttq?.track(
    TIKTOK_NAME[event],
    { contents: items.map((i) => ({ content_id: i.id, content_type: "product", content_name: i.name, quantity: i.quantity, price: i.price })), value, currency: "DZD" },
    opts.eventId ? { event_id: opts.eventId } : undefined,
  );
}

/** Keeps the ad click ids of the landing link (fbclid / ttclid) for a week, so the order can still match the ad later. */
export function captureClickIds(search: string = location.search) {
  const p = new URLSearchParams(search);
  const fbclid = p.get("fbclid"), ttclid = p.get("ttclid");
  if (!fbclid && !ttclid) return;
  try {
    const old = JSON.parse(localStorage.getItem(CLICKS) ?? "{}") as Record<string, unknown>;
    localStorage.setItem(CLICKS, JSON.stringify({ ...old, ...(fbclid ? { fbc: `fb.1.${Date.now()}.${fbclid}` } : {}), ...(ttclid ? { ttclid } : {}), at: Date.now() }));
  } catch {
    // storage blocked
  }
}

const cookie = (name: string) => document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))?.[1];

/**
 * What the order sends so the server copy of the purchase matches the ad (only with consent; the API hashes the
 * phone itself and erases all of this once sent). Undefined when the visitor said no or no pixel is on.
 */
export function adMatchForOrder(consentRequired: boolean): { consent: true; fbp?: string; fbc?: string; ttp?: string; ttclid?: string; pageUrl?: string } | undefined {
  if (consentRequired && readConsent() !== "yes") return undefined;
  if (!consentRequired && readConsent() === "no") return undefined;
  let clicks: { fbc?: string; ttclid?: string; at?: number } = {};
  try {
    clicks = JSON.parse(localStorage.getItem(CLICKS) ?? "{}") as typeof clicks;
    if (!clicks.at || Date.now() - clicks.at > CLICK_MAX_AGE) clicks = {};
  } catch {
    clicks = {};
  }
  const dec = (v?: string) => (v ? decodeURIComponent(v) : undefined);
  return {
    consent: true,
    fbp: dec(cookie("_fbp")),
    fbc: dec(cookie("_fbc")) ?? clicks.fbc,
    ttp: dec(cookie("_ttp")),
    ttclid: clicks.ttclid,
    pageUrl: `${location.origin}${location.pathname}`,
  };
}

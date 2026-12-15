"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { trackOrderAction, type TrackResult } from "@/app/[locale]/track/actions";
import { Link, useRouter } from "@/i18n/navigation";
import { forgetOrder, readRecentOrders, rememberOrder } from "@/lib/recent-orders";

type Failure = Extract<TrackResult, { ok: false }>["error"];

/** Order number + phone → opens the order page (the phone is only compared on the server, never kept here). */
export function TrackOrderForm() {
  const t = useTranslations("track");
  const router = useRouter();
  const [error, setError] = useState<Failure | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const n = Number(String(data.get("number") ?? "").replace(/[#\s]/g, ""));
    const phone = String(data.get("phone") ?? "");
    setError(null);
    start(async () => {
      const r = await trackOrderAction(n, phone);
      if (!r.ok) return setError(r.error);
      rememberOrder(r.orderNumber, r.token);
      router.push(`/order/${r.orderNumber}?t=${r.token}`);
    });
  }

  const field = "h-12 w-full rounded-2xl border border-line bg-paper px-4 text-[15px] outline-none transition focus:border-ink rtl:text-right";
  return (
    <form onSubmit={submit} className="space-y-3 rounded-[var(--radius-card)] border border-line p-5">
      <label className="block space-y-1.5">
        <span className="text-[11px] text-muted">{t("number")}</span>
        <input name="number" required inputMode="numeric" autoComplete="off" placeholder="1002" dir="ltr" className={field} />
      </label>
      <label className="block space-y-1.5">
        <span className="text-[11px] text-muted">{t("phone")}</span>
        <input name="phone" required type="tel" inputMode="tel" autoComplete="tel" placeholder="0550 12 34 56" dir="ltr" className={field} />
      </label>
      {error ? (
        <p role="alert" className="text-[12px] text-danger">
          {t(`errors.${error}`)}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="h-12 w-full rounded-full bg-ink text-[11px] font-bold uppercase tracking-wide text-paper transition hover:bg-ink/85 disabled:opacity-60"
      >
        {pending ? t("searching") : t("submit")}
      </button>
      <p className="text-[11px] leading-relaxed text-muted">{t("hint")}</p>
    </form>
  );
}

const KEY = "recent_orders";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
const snapshot = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};

/** Orders placed or opened on this device (newest first), each with a "remove" button. Hidden when there is none. */
export function RecentOrders() {
  const t = useTranslations("track");
  const format = useFormatter();
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  const orders = useMemo(() => (raw ? readRecentOrders() : []), [raw]);
  if (orders.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="label">{t("recent")}</h2>
      <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
        {orders.map((o) => (
          <li key={o.n} className="flex items-center gap-3 px-4 py-3">
            <Link href={`/order/${o.n}?t=${o.t}`} className="min-w-0 flex-1">
              <span className="block text-sm font-bold" dir="ltr">
                #{o.n}
              </span>
              <span className="block text-[12px] text-muted">{format.dateTime(new Date(o.at), { dateStyle: "medium" })}</span>
            </Link>
            <Link href={`/order/${o.n}?t=${o.t}`} className="rounded-full bg-ink px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-paper">
              {t("open")}
            </Link>
            <button
              type="button"
              onClick={() => {
                forgetOrder(o.n);
                listeners.forEach((l) => l());
              }}
              aria-label={t("remove", { number: o.n })}
              className="grid size-9 place-items-center rounded-full text-muted hover:bg-mist hover:text-ink"
            >
              <span aria-hidden>×</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-[11px] leading-relaxed text-muted">{t("recentHint")}</p>
    </section>
  );
}

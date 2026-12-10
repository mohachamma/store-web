"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { stockAlertAction, type StockAlertResult } from "@/app/[locale]/stock-alert-actions";
import type { Locale } from "@/i18n/routing";
import { BellIcon, CloseIcon } from "./icons";

const KEY = "notify_phone";
const savedPhone = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};

/**
 * "Tell me when it is back": a small sheet (bottom sheet on phones, dialog on desktop) asking for a WhatsApp
 * number for one sold-out size. The owner sends one message when the size is back; the number is then erased.
 */
export function NotifyMe({ variantId, label, onClose }: { variantId: string; /** "Hoodie — M · black" */ label: string; onClose: () => void }) {
  const t = useTranslations("notify");
  const locale = useLocale() as Locale;
  const ref = useRef<HTMLDialogElement>(null);
  // Only opened after a tap, so this browser's last number can be read right away.
  const [phone, setPhone] = useState(savedPhone);
  const [state, setState] = useState<StockAlertResult | "sending" | null>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const close = () => ref.current?.close();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    const r = await stockAlertAction(variantId, phone, locale);
    setState(r);
    if (r === "ok") {
      try {
        localStorage.setItem(KEY, phone.trim());
      } catch {}
    }
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && close()}
      aria-labelledby="notify-title"
      className="m-0 mt-auto w-screen max-w-none rounded-t-[28px] bg-paper p-0 text-ink shadow-2xl backdrop:bg-black/50 md:m-auto md:w-[min(440px,92vw)] md:rounded-[28px]"
    >
      <div className="px-5 pb-[calc(22px+env(safe-area-inset-bottom))] pt-4">
        <header className="flex items-center gap-3">
          <BellIcon size={20} />
          <h2 id="notify-title" className="label min-w-0 flex-1 text-[13px]">{t("title")}</h2>
          <button type="button" onClick={close} aria-label={t("close")} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-mist">
            <CloseIcon size={18} />
          </button>
        </header>
        <p className="mt-1 text-[12px] text-muted">{label}</p>

        {state === "ok" ? (
          <div className="mt-5 space-y-4" role="status">
            <p className="rounded-2xl bg-mist p-4 text-[13px] leading-relaxed">{t("done")}</p>
            <button type="button" onClick={close} className="h-11 w-full rounded-full bg-ink text-[11px] font-bold uppercase tracking-wide text-paper">
              {t("ok")}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-3">
            <p className="text-[13px] leading-relaxed text-ink/80">{t("intro")}</p>
            <label className="block space-y-1.5">
              <span className="text-[11px] text-muted">{t("phone")}</span>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                dir="ltr"
                required
                minLength={9}
                maxLength={20}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (state && state !== "sending") setState(null);
                }}
                placeholder="05xx xx xx xx"
                aria-invalid={state === "invalid_phone"}
                className="h-12 w-full rounded-2xl border border-line bg-paper px-4 text-[15px] outline-none transition focus:border-ink rtl:text-right"
              />
            </label>
            {state && state !== "sending" ? (
              <p role="alert" className="text-[12px] text-danger">{t(`errors.${state as Exclude<StockAlertResult, "ok">}`)}</p>
            ) : null}
            <button
              type="submit"
              disabled={state === "sending"}
              className="h-11 w-full rounded-full bg-ink text-[11px] font-bold uppercase tracking-wide text-paper transition hover:bg-ink/85 disabled:opacity-60"
            >
              {state === "sending" ? t("sending") : t("submit")}
            </button>
            <p className="text-[11px] leading-relaxed text-muted">{t("privacy")}</p>
          </form>
        )}
      </div>
    </dialog>
  );
}

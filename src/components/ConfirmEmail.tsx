"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { confirmEmailAction, mergeFavoritesAction } from "@/app/[locale]/account/actions";
import { Link, useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { favorites } from "@/lib/favorites";

/**
 * Reads the session Supabase puts after "#" in the confirmation link (never sent to a server by the browser),
 * removes it from the address bar, signs the customer in and opens their account.
 */
export function ConfirmEmail() {
  const t = useTranslations("account");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const token = hash.get("access_token");
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
    if (!token) {
      // Expired / already used link (Supabase sends `#error=…`), or the page opened by hand.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFailed(true);
      return;
    }
    void (async () => {
      const r = await confirmEmailAction(token);
      if (!r.ok) return setFailed(true);
      const merged = await mergeFavoritesAction(favorites.ids(), locale).catch(() => null);
      if (merged) favorites.replace(merged.products);
      router.replace("/account");
      router.refresh();
    })();
  }, [locale, router]);

  return (
    <div className="mx-auto w-full max-w-sm space-y-5 px-4 py-10">
      <h1 className="text-lg font-bold">{t("confirmedTitle")}</h1>
      {failed ? (
        <div className="space-y-4">
          <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">{t("confirmedFailed")}</p>
          <Link href="/account" className="flex h-12 w-full items-center justify-center rounded-full bg-ink text-xs font-bold uppercase tracking-wide text-paper">
            {t("backToLogin")}
          </Link>
        </div>
      ) : (
        <p className="text-sm text-muted">{t("confirmedWait")}</p>
      )}
    </div>
  );
}

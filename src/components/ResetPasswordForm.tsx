"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { resetPasswordAction } from "@/app/[locale]/account/actions";
import { Link, useRouter } from "@/i18n/navigation";

const field = "h-12 w-full rounded-xl bg-mist px-4 text-sm outline-none transition placeholder:text-muted focus:bg-paper focus:ring-2 focus:ring-ink/15";

/**
 * Reads the recovery session Supabase puts after "#" in the link (never sent to any server by the browser),
 * removes it from the address bar at once, then lets the customer choose a new password.
 */
export function ResetPasswordForm() {
  const t = useTranslations("account");
  const router = useRouter();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const errorText = (c: string) => (t.has(`errors.${c}`) ? t(`errors.${c}`) : t("errors.generic"));

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const found = hash.get("type") === "recovery" ? hash.get("access_token") : null;
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
    // Reading the address is only possible in the browser, after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(found);
  }, []);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password !== String(f.get("confirm"))) return setError(t("errors.mismatch"));
    setError(null);
    start(async () => {
      const r = await resetPasswordAction(token!, password);
      if (!r.ok) return setError(errorText(r.code));
      router.replace("/account");
      router.refresh();
    });
  }

  if (token === undefined) return <div className="mx-auto max-w-sm px-4 py-10 text-sm text-muted">{t("wait")}</div>;
  return (
    <div className="mx-auto w-full max-w-sm space-y-5 px-4 py-10">
      <div className="space-y-1">
        <h1 className="text-lg font-bold">{t("resetTitle")}</h1>
        {token ? <p className="text-sm text-muted">{t("resetText")}</p> : null}
      </div>
      {token ? (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold" htmlFor="r-password">{t("newPassword")}</label>
            <input id="r-password" name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" dir="ltr" className={`${field} text-start`} />
            <p className="mt-1 text-[11px] text-muted">{t("passwordHint")}</p>
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold" htmlFor="r-confirm">{t("confirmPassword")}</label>
            <input id="r-confirm" name="confirm" type="password" required minLength={8} maxLength={72} autoComplete="new-password" dir="ltr" className={`${field} text-start`} />
          </div>
          {error ? <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p> : null}
          <button type="submit" disabled={pending} className="h-12 w-full rounded-full bg-ink text-xs font-bold uppercase tracking-wide text-paper disabled:bg-muted">
            {pending ? t("wait") : t("resetSave")}
          </button>
        </form>
      ) : (
        <div className="space-y-4">
          <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">{t("errors.invalid_link")}</p>
          <Link href="/account" className="flex h-12 w-full items-center justify-center rounded-full bg-ink text-xs font-bold uppercase tracking-wide text-paper">
            {t("backToLogin")}
          </Link>
        </div>
      )}
    </div>
  );
}

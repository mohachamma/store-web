"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import type { SiteTracking } from "@/lib/api/types";
import { captureClickIds, loadPixels, readConsent, trackPageView, writeConsent } from "@/lib/pixels";

/**
 * Loads the owner's Facebook / TikTok pixels (dashboard → Marketing) — after the visitor's "yes" when the owner
 * asks for consent — sends a page view on every page change, and shows the small cookie bar until answered.
 */
export function AdPixels({ tracking }: { tracking: SiteTracking }) {
  const t = useTranslations("consent");
  const pathname = usePathname();
  const any = !!(tracking.metaPixelId || tracking.tiktokPixelId);
  const [answer, setAnswer] = useState<"yes" | "no" | null | undefined>(undefined); // undefined = not read yet (server render)
  const loaded = useRef(false);
  const first = useRef(true);

  useEffect(() => {
    captureClickIds();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the cookie is only readable in the browser
    setAnswer(readConsent());
  }, []);

  const allowed = answer !== undefined && (tracking.consentRequired ? answer === "yes" : answer !== "no");
  useEffect(() => {
    if (!any || !allowed || loaded.current) return;
    loaded.current = true;
    loadPixels({ meta: tracking.metaPixelId, tiktok: tracking.tiktokPixelId });
  }, [any, allowed, tracking.metaPixelId, tracking.tiktokPixelId]);

  useEffect(() => {
    if (first.current) {
      first.current = false; // the base code already counted the landing page
      return;
    }
    if (loaded.current) trackPageView();
  }, [pathname]);

  if (!any || !tracking.consentRequired || answer !== null) return null;
  const decide = (v: "yes" | "no") => {
    writeConsent(v);
    setAnswer(v);
  };
  return (
    <div role="dialog" aria-live="polite" aria-label={t("accept")} className="fixed inset-x-3 bottom-[calc(var(--tabbar-h,76px)+env(safe-area-inset-bottom)+8px)] z-40 mx-auto max-w-xl rounded-2xl bg-ink p-4 text-paper shadow-2xl md:bottom-6 [animation:fade-in_.3s_ease]">
      <p className="text-[12px] leading-relaxed">
        {tracking.consentText ?? t("text")}{" "}
        <Link href="/legal/privacy" className="underline underline-offset-2 opacity-80">{t("privacy")}</Link>
      </p>
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={() => decide("no")} className="h-9 rounded-full px-4 text-[11px] font-semibold opacity-80 hover:opacity-100">{t("decline")}</button>
        <button type="button" onClick={() => decide("yes")} className="h-9 rounded-full bg-paper px-5 text-[11px] font-bold text-ink">{t("accept")}</button>
      </div>
    </div>
  );
}

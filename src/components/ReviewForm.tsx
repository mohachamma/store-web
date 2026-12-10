"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { submitReviewAction, type SubmitReviewResult } from "@/app/[locale]/review-actions";
import type { Locale } from "@/i18n/routing";
import { CloseIcon } from "./icons";

const MAX_PHOTOS = 3;
const NAME_KEY = "review_name";

/** Shrinks a photo in the browser (≤1280 px, WebP) so a few of them fit in one upload. */
async function shrink(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.82));
    if (!blob || blob.type !== "image/webp") {
      const jpg = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
      return jpg ? new File([jpg], "photo.jpg", { type: "image/jpeg" }) : file;
    }
    return new File([blob], "photo.webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

type Props = { orderNumber: number; token: string; itemId: string; label: string };

/** "Rate this item" button + sheet on the order page (only for delivered orders): stars, name, text, up to 3 photos. */
export function ReviewForm({ orderNumber, token, itemId, label }: Props) {
  const t = useTranslations("reviewForm");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="h-8 shrink-0 rounded-full bg-ink px-4 text-[11px] font-bold text-paper transition hover:bg-ink/85">
        {t("open")}
      </button>
      {open ? <ReviewSheet orderNumber={orderNumber} token={token} itemId={itemId} label={label} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function ReviewSheet({ orderNumber, token, itemId, label, onClose }: Props & { onClose: () => void }) {
  const t = useTranslations("reviewForm");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [rating, setRating] = useState(0);
  const [name, setName] = useState(() => {
    try {
      return localStorage.getItem(NAME_KEY) ?? "";
    } catch {
      return "";
    }
  });
  const [body, setBody] = useState("");
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [state, setState] = useState<SubmitReviewResult | "sending" | "no_rating" | null>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), [photos]);
  const close = () => ref.current?.close();
  const done = state === "pending" || state === "published";

  const addPhotos = async (files: FileList | null) => {
    if (!files) return;
    const room = MAX_PHOTOS - photos.length;
    const picked = Array.from(files).filter((f) => f.type.startsWith("image/")).slice(0, room);
    const small = await Promise.all(picked.map(shrink));
    setPhotos((cur) => [...cur, ...small.map((file) => ({ file, url: URL.createObjectURL(file) }))].slice(0, MAX_PHOTOS));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return setState("no_rating");
    setState("sending");
    const form = new FormData();
    form.append("orderItemId", itemId);
    form.append("rating", String(rating));
    form.append("name", name.trim());
    form.append("body", body.trim());
    form.append("locale", locale);
    photos.forEach((p) => form.append("photos", p.file));
    const r = await submitReviewAction(orderNumber, token, form);
    setState(r);
    if (r === "pending" || r === "published") {
      try {
        localStorage.setItem(NAME_KEY, name.trim());
      } catch {}
    }
  };

  return (
    <dialog
      ref={ref}
      onClose={() => {
        if (done) router.refresh();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && close()}
      aria-labelledby="review-title"
      className="m-0 mt-auto max-h-[92svh] w-screen max-w-none overflow-y-auto rounded-t-[28px] bg-paper p-0 text-ink shadow-2xl backdrop:bg-black/50 md:m-auto md:w-[min(480px,92vw)] md:rounded-[28px]"
    >
      <div className="px-5 pb-[calc(22px+env(safe-area-inset-bottom))] pt-4">
        <header className="flex items-center gap-3">
          <h2 id="review-title" className="label min-w-0 flex-1 text-[13px]">{t("title")}</h2>
          <button type="button" onClick={close} aria-label={t("close")} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-mist">
            <CloseIcon size={18} />
          </button>
        </header>
        <p className="mt-1 text-[12px] text-muted">{label}</p>

        {done ? (
          <div className="mt-5 space-y-4" role="status">
            <p className="rounded-2xl bg-mist p-4 text-[13px] leading-relaxed">{state === "published" ? t("thanksPublished") : t("thanksPending")}</p>
            <button type="button" onClick={close} className="h-11 w-full rounded-full bg-ink text-[11px] font-bold uppercase tracking-wide text-paper">
              {t("ok")}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-4">
            <fieldset>
              <legend className="text-[11px] text-muted">{t("rating")}</legend>
              <div className="mt-1 flex gap-1" dir="ltr">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setRating(s);
                      if (state === "no_rating") setState(null);
                    }}
                    aria-label={t("starsN", { count: s })}
                    aria-pressed={rating === s}
                    className={`text-3xl leading-none transition active:scale-90 ${s <= rating ? "text-amber-500" : "text-line"}`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="block space-y-1.5">
              <span className="text-[11px] text-muted">{t("name")}</span>
              <input
                required
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="given-name"
                placeholder={t("namePlaceholder")}
                className="h-12 w-full rounded-2xl border border-line bg-paper px-4 text-[15px] outline-none transition focus:border-ink"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[11px] text-muted">{t("body")}</span>
              <textarea
                maxLength={1500}
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={t("bodyPlaceholder")}
                dir="auto"
                className="w-full rounded-2xl border border-line bg-paper px-4 py-3 text-[14px] outline-none transition focus:border-ink"
              />
            </label>
            <div className="space-y-1.5">
              <span className="text-[11px] text-muted">{t("photos")}</span>
              <div className="flex flex-wrap gap-2">
                {photos.map((p, i) => (
                  <div key={p.url} className="relative size-20 overflow-hidden rounded-xl bg-mist">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local preview (blob URL) */}
                    <img src={p.url} alt="" className="size-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotos((cur) => cur.filter((_, k) => k !== i))}
                      aria-label={t("removePhoto")}
                      className="absolute end-1 top-1 grid size-6 place-items-center rounded-full bg-paper/90"
                    >
                      <CloseIcon size={12} />
                    </button>
                  </div>
                ))}
                {photos.length < MAX_PHOTOS ? (
                  <label className="grid size-20 cursor-pointer place-items-center rounded-xl border border-dashed border-line text-2xl text-muted transition hover:border-ink">
                    <span aria-hidden>+</span>
                    <span className="sr-only">{t("addPhoto")}</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="sr-only" onChange={(e) => { void addPhotos(e.target.files); e.target.value = ""; }} />
                  </label>
                ) : null}
              </div>
            </div>
            {state && state !== "sending" ? (
              <p role="alert" className="text-[12px] text-danger">{t(`errors.${state}`)}</p>
            ) : null}
            <button
              type="submit"
              disabled={state === "sending"}
              className="h-11 w-full rounded-full bg-ink text-[11px] font-bold uppercase tracking-wide text-paper transition hover:bg-ink/85 disabled:opacity-60"
            >
              {state === "sending" ? t("sending") : t("submit")}
            </button>
            <p className="text-[11px] leading-relaxed text-muted">{t("note")}</p>
          </form>
        )}
      </div>
    </dialog>
  );
}

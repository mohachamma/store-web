"use client";

import { useBrand } from "@/components/BrandProvider";
import { Link } from "@/i18n/navigation";

/** The store's small logo mark (when uploaded) with its name beside it, else the name alone as a wide-spaced text mark. */
export function Wordmark({ className = "" }: { className?: string }) {
  const { name, logoUrl } = useBrand();
  return (
    <Link
      href="/"
      dir="ltr"
      className={`font-display text-[22px] font-medium uppercase leading-none tracking-[0.28em] text-ink ${className}`}
      aria-label={name}
    >
      {logoUrl ? (
        // The logo is a small square mark: the name is written next to it, as in the owner's horizontal logo.
        <span className="inline-flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element -- one small logo chosen by the owner; its size is not known in advance */}
          <img src={logoUrl} alt="" className="h-8 w-auto max-w-[56px] object-contain" />
          <span className="text-[15px] tracking-[0.2em]">{name}</span>
        </span>
      ) : (
        name
      )}
    </Link>
  );
}

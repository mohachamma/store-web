"use client";

import { useBrand } from "@/components/BrandProvider";
import { Link } from "@/i18n/navigation";

/** The store's logo when the owner uploaded one, else its name as a wide-spaced text mark. */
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
        // eslint-disable-next-line @next/next/no-img-element -- one small logo chosen by the owner; its size is not known in advance
        <img src={logoUrl} alt={name} className="h-8 w-auto max-w-[180px] object-contain" />
      ) : (
        name
      )}
    </Link>
  );
}

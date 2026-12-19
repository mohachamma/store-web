"use client";

import { FadeImage } from "./FadeImage";
import { useState, ViewTransition } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { ProductSummary } from "@/lib/api/types";
import { ColorDots } from "./ColorDots";
import { Price } from "./Price";
import { Stars } from "./Stars";

/**
 * Shared product card: photo on light grey, small bold uppercase name, price, color dots.
 * Tapping a dot swaps the photo to the first one the owner linked to that color, and the card then opens the
 * product page on that color (`?color=`).
 */
export function ProductCard({
  product,
  size = "row",
  priority = false,
  morph = true,
}: {
  product: ProductSummary;
  size?: "row" | "grid";
  priority?: boolean;
  /** Give the photo a shared-element name (off for secondary rows like "related"). */
  morph?: boolean;
}) {
  const t = useTranslations("product");
  const discount =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round((1 - product.price / product.compareAtPrice) * 100)
      : 0;
  const [picked, setPicked] = useState<string | null>(null);
  const pickedColor = picked ? product.colors.find((c) => c.name === picked) : undefined;
  const photo = pickedColor?.image ?? product.image.url;
  const href = picked ? `/products/${product.slug}?color=${encodeURIComponent(picked)}` : `/products/${product.slug}`;
  const canPick = product.colors.length > 1 && product.colors.some((c) => c.image);

  return (
    <div className={size === "row" ? "w-[38vw] max-w-[210px] shrink-0 snap-start md:w-[200px]" : ""}>
    <Link href={href} className="group block">
      <MaybeMorph name={morph ? `product-${product.slug}` : null}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-mist transition-transform duration-200 ease-out group-active:scale-[.96]">
        <FadeImage
          key={photo}
          src={photo}
          alt={product.image.alt}
          fill
          priority={priority}
          sizes="(min-width: 768px) 210px, 40vw"
          className="object-contain p-3 transition duration-500 group-hover:scale-[1.04]"
        />
        <div className="absolute start-2 top-2 flex gap-1">
          {product.isNew ? (
            <span className="rounded-full bg-paper px-2 py-0.5 text-[10px] font-bold uppercase">{t("new")}</span>
          ) : null}
          {discount ? (
            <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-paper" dir="ltr">
              -{discount}%
            </span>
          ) : null}
        </div>
      </div>
      </MaybeMorph>
      <div className="mt-2.5 space-y-1 px-0.5">
        {product.brand ? <p className="truncate text-[10px] uppercase tracking-[0.14em] text-muted">{product.brand.name}</p> : null}
        <h3 className="label line-clamp-2">{product.name}</h3>
        <Price value={product.price} compareAt={product.compareAtPrice} className="text-[11px] text-muted" />
        {product.rating ? (
          <p className="flex items-center gap-1 text-[10px] text-muted">
            <Stars value={product.rating.average} size={11} label={t("ratingLabel", { average: product.rating.average, count: product.rating.count })} />
            <span className="tabular-nums" aria-hidden>({product.rating.count})</span>
          </p>
        ) : null}
      </div>
    </Link>
      <div className="px-0.5">
        {canPick ? (
          <ColorDots colors={product.colors} active={picked} onPick={(name) => setPicked((cur) => (cur === name ? null : name))} />
        ) : (
          <ColorDots colors={product.colors} />
        )}
      </div>
    </div>
  );
}

function MaybeMorph({ name, children }: { name: string | null; children: React.ReactNode }) {
  return name ? (
    <ViewTransition name={name} share="morph" default="none">
      {children}
    </ViewTransition>
  ) : (
    <>{children}</>
  );
}

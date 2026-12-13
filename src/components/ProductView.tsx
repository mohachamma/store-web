"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/api/types";
import { track } from "@/lib/pixels";
import { countVisit } from "@/lib/visits";
import { BuyPanel } from "./BuyPanel";
import { ProductGallery } from "./ProductGallery";

/** Photos to show for a color: its own photos plus the ones that fit every color; everything when none are linked. */
export function imagesForColor(images: Product["images"], color: string | null): Product["images"] {
  if (!color) return images;
  const same = (c: string | null) => c !== null && c.trim().toLowerCase() === color.trim().toLowerCase();
  const own = images.filter((i) => same(i.color));
  if (own.length === 0) return images.filter((i) => i.color === null).length ? images.filter((i) => i.color === null) : images;
  return images.filter((i) => i.color === null || same(i.color));
}

/** Product page body: tapping a color swaps the gallery to that color's photos and picks that color's variants. */
export function ProductView({ product, breadcrumb, freeShippingOver = null }: { product: Product; breadcrumb?: React.ReactNode; /** Free-delivery threshold, for the bar in the "added" popup. */ freeShippingOver?: number | null }) {
  const firstColor = product.variants.find((v) => v.stock > 0 && v.color)?.color ?? product.variants.find((v) => v.color)?.color ?? null;
  const [color, setColor] = useState<string | null>(firstColor);
  // A product card can open this page on the color the visitor tapped (`?color=`). Read after hydration so the
  // page itself stays static.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("color")?.trim().toLowerCase();
    const match = wanted ? product.variants.find((v) => v.color && v.color.trim().toLowerCase() === wanted)?.color : undefined;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from the URL after hydration
    if (match) setColor(match);
  }, [product.variants]);
  useEffect(() => {
    track("ViewContent", [{ id: product.id, name: product.name, price: product.price, quantity: 1 }]);
    countVisit({ type: "product", productId: product.id });
  }, [product.id, product.name, product.price]);
  const images = imagesForColor(product.images, color);
  return (
    <>
      <ProductGallery key={color ?? "all"} images={images} slug={product.slug} />
      <BuyPanel product={product} color={color} onColor={setColor} breadcrumb={breadcrumb} freeShippingOver={freeShippingOver} />
    </>
  );
}

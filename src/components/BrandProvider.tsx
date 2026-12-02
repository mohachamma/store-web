"use client";

import { createContext, useContext, type ReactNode } from "react";
import { brand as fallback } from "@/config/brand";

/** The store's own name and logo, edited in the dashboard (GET /catalog/site → brand). */
export type StoreBrand = { name: string; logoUrl: string | null; iconUrl?: string | null };

const BrandContext = createContext<StoreBrand>({ name: fallback.name, logoUrl: null });

export function BrandProvider({ brand, children }: { brand: StoreBrand; children: ReactNode }) {
  return <BrandContext.Provider value={brand}>{children}</BrandContext.Provider>;
}

export const useBrand = () => useContext(BrandContext);

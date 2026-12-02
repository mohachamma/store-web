import { brand as fallback } from "@/config/brand";
import { api } from "@/lib/api";
import type { Locale } from "@/i18n/routing";

/** The store's name and logo from the dashboard (cached with the rest of the site texts). Never throws: the built-in name is the fallback. */
export async function getStoreBrand(locale: Locale): Promise<{ name: string; logoUrl: string | null; iconUrl: string | null }> {
  try {
    return (await api.getSite(locale)).brand;
  } catch {
    return { name: fallback.name, logoUrl: null, iconUrl: null };
  }
}

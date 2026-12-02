import type { MetadataRoute } from "next";
import { brand as fallback } from "@/config/brand";
import { routing } from "@/i18n/routing";
import { api } from "@/lib/api";

/** What a phone shows when the shop is added to the home screen: the name and the icon the owner chose in the dashboard. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const site = await api.getSite(routing.defaultLocale).catch(() => null);
  const name = site?.brand.name ?? fallback.name;
  return {
    name,
    short_name: name.length > 12 ? name.slice(0, 12) : name,
    start_url: `/${routing.defaultLocale}`,
    display: "standalone",
    background_color: fallback.colors.paper,
    theme_color: fallback.colors.paper,
    icons: site?.brand.iconUrl
      ? [
          { src: "/brand-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/brand-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/brand-icon/192m", sizes: "192x192", type: "image/png", purpose: "maskable" },
          { src: "/brand-icon/512m", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ]
      : [],
  };
}

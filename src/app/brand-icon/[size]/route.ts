import sharp from "sharp";
import { routing } from "@/i18n/routing";
import { api } from "@/lib/api";

/** Browser tab (32), iPhone home screen (180) and Android (192 / 512). */
const SIZES = new Set([32, 180, 192, 512]);

/**
 * The store's square icon (uploaded in the dashboard) as a PNG of the requested size, with its transparency kept (no background is
 * added). Browsers and phones want PNG for tab and home-screen icons, while the dashboard stores web-friendly images, so it is converted
 * here. 404 when no icon was uploaded (the page then keeps its default icon).
 */
export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const size = Number((await params).size);
  if (!SIZES.has(size)) return new Response(null, { status: 404 });
  const iconUrl = (await api.getSite(routing.defaultLocale).catch(() => null))?.brand.iconUrl;
  if (!iconUrl) return new Response(null, { status: 404 });
  const res = await fetch(iconUrl, { next: { revalidate: 300, tags: ["api"] } });
  if (!res.ok) return new Response(null, { status: 404 });
  const png = await sharp(Buffer.from(await res.arrayBuffer())).resize(size, size, { fit: "cover" }).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { "content-type": "image/png", "cache-control": "public, max-age=300, s-maxage=300, stale-while-revalidate=86400" } });
}

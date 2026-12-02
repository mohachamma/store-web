import sharp from "sharp";
import { routing } from "@/i18n/routing";
import { api } from "@/lib/api";

/**
 * Sizes: 32 = browser tab (keeps the icon's transparency); 180 = iPhone home screen; 192 / 512 = Android; "192m" / "512m" = Android
 * "maskable" versions. Phones do not like transparent icons: iPhone paints transparent corners black and Android puts the icon on a white
 * disc, so those versions are drawn on the icon's own background colour.
 */
const SIZES = new Set(["32", "180", "192", "512", "192m", "512m"]);

/** The tile colour of the icon (a pixel just inside its top edge); white when the icon has no solid tile. */
async function tileColour(icon: Buffer): Promise<{ r: number; g: number; b: number; alpha: number }> {
  const { data, info } = await sharp(icon).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const i = (Math.floor(info.height * 0.08) * info.width + Math.floor(info.width / 2)) * 4;
  return data[i + 3]! > 200 ? { r: data[i]!, g: data[i + 1]!, b: data[i + 2]!, alpha: 1 } : { r: 255, g: 255, b: 255, alpha: 1 };
}

/**
 * The store's square icon (uploaded in the dashboard) as a PNG of the requested size. Browsers and phones want PNG for tab and
 * home-screen icons, while the dashboard stores web-friendly images, so it is converted here. 404 when no icon was uploaded
 * (the page then keeps its default icon).
 */
export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const key = (await params).size;
  if (!SIZES.has(key)) return new Response(null, { status: 404 });
  const maskable = key.endsWith("m");
  const size = Number(maskable ? key.slice(0, -1) : key);
  const iconUrl = (await api.getSite(routing.defaultLocale).catch(() => null))?.brand.iconUrl;
  if (!iconUrl) return new Response(null, { status: 404 });
  const res = await fetch(iconUrl, { next: { revalidate: 300, tags: ["api"] } });
  if (!res.ok) return new Response(null, { status: 404 });
  const source = Buffer.from(await res.arrayBuffer());

  let png: Buffer;
  if (key === "180") {
    png = await sharp(source).resize(size, size, { fit: "cover" }).flatten({ background: await tileColour(source) }).png().toBuffer();
  } else if (maskable) {
    // Android crops maskable icons to a circle or rounded square: keep the artwork inside the central safe zone.
    const background = await tileColour(source);
    const inner = Math.round(size * 0.72);
    const art = await sharp(source).resize(inner, inner, { fit: "cover" }).flatten({ background }).png().toBuffer();
    png = await sharp({ create: { width: size, height: size, channels: 4, background } }).composite([{ input: art, gravity: "centre" }]).png().toBuffer();
  } else {
    png = await sharp(source).resize(size, size, { fit: "cover" }).png().toBuffer();
  }
  return new Response(new Uint8Array(png), { headers: { "content-type": "image/png", "cache-control": "public, max-age=300, s-maxage=300, stale-while-revalidate=86400" } });
}

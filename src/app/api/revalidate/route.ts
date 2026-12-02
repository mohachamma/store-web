import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";

/**
 * The API calls this right after the owner saves something in the dashboard, so the storefront shows it immediately
 * instead of waiting for the cached copy to expire. Only the API can call it: it must send STOREFRONT_SECRET.
 */
export async function POST(request: Request) {
  const secret = process.env.STOREFRONT_SECRET;
  const sent = request.headers.get("x-storefront-secret") ?? "";
  const a = Buffer.from(sent);
  const b = Buffer.from(secret ?? "");
  if (!secret || a.length !== b.length || !timingSafeEqual(a, b)) return Response.json({ ok: false }, { status: 401 });
  revalidateTag("api", { expire: 0 });
  return Response.json({ ok: true });
}

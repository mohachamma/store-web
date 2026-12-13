import { after } from "next/server";

/**
 * Receives the browser's visit events and passes them to the API together with the visitor's address and browser
 * name (proved with STOREFRONT_SECRET). The API keeps only counters and a one-way daily code, never the address.
 * Always answers 204 at once; the forwarding happens after the answer.
 */
export async function POST(request: Request) {
  const base = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
  const secret = process.env.STOREFRONT_SECRET;
  const mock = process.env.NEXT_PUBLIC_USE_MOCK === "true";
  const text = await request.text().catch(() => "");
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const ua = (request.headers.get("user-agent") ?? "").slice(0, 400);
  if (base && secret && !mock && ip && ua && text.length > 0 && text.length <= 2000) {
    after(async () => {
      try {
        await fetch(`${base}/analytics/events`, {
          method: "POST",
          cache: "no-store",
          headers: { "content-type": "application/json", "x-storefront-secret": secret, "x-client-ip": ip, "x-client-ua": ua },
          body: text,
          signal: AbortSignal.timeout(5000),
        });
      } catch {
        /* a lost statistic is not worth an error */
      }
    });
  }
  return new Response(null, { status: 204 });
}

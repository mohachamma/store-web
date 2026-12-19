import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { withSentryConfig } from "@sentry/nextjs/config";

/** "images.shop.dz" (https) or a full origin such as "http://localhost:54321" for local development. */
function imagePatterns(value?: string) {
  if (!value) return [];
  const u = new URL(value.includes("://") ? value : `https://${value}`);
  return [{ protocol: u.protocol.replace(":", "") as "http" | "https", hostname: u.hostname, ...(u.port ? { port: u.port } : {}) }];
}

const nextConfig: NextConfig = {
  // Do not announce the framework in every response.
  poweredByHeader: false,
  // Review photos go through a server action (resized in the browser first; up to 3 per review). Vercel accepts 4.5 MB.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // Placeholder art is SVG; real product photos will come from Supabase Storage.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    // Uploaded images live on Cloudflare R2: set NEXT_PUBLIC_IMAGE_HOST to its public host (e.g. images.yourstore.dz).
    remotePatterns: imagePatterns(process.env.NEXT_PUBLIC_IMAGE_HOST),
    // Image URLs are immutable (random keys), so optimised copies can be cached for a month.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // AVIF first (about 20–30 % lighter than WebP; every recent iPhone / Android), WebP for older browsers.
    formats: ["image/avif", "image/webp"],
  },
  // Security headers on every page: never shown inside another site's frame (clickjacking on checkout), no MIME guessing,
  // no plugins, no <base> hijack, no camera/microphone/location, HTTPS only.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), usb=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
    ];
  },
};

// Sentry: source maps are uploaded only when SENTRY_AUTH_TOKEN is set (readable stack traces); otherwise nothing changes.
export default withSentryConfig(createNextIntlPlugin()(nextConfig), {
  org: "elbessstore",
  project: "store-web",
  sentryUrl: "https://de.sentry.io",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
  telemetry: false,
});

/**
 * Only our own image store (NEXT_PUBLIC_IMAGE_HOST) or a file of this site: this server never downloads from another address,
 * whatever the saved setting says.
 */
export function iconSource(iconUrl: string, requestUrl: string, imageHost = process.env.NEXT_PUBLIC_IMAGE_HOST): URL | null {
  try {
    if (iconUrl.startsWith("/")) {
      // "/\\host" or "//host" would leave this site: the resolved address must stay on the same origin.
      const own = new URL(requestUrl);
      const u = new URL(iconUrl, own);
      return u.origin === own.origin ? u : null;
    }
    if (!imageHost) return null;
    const allowed = new URL(imageHost.includes("://") ? imageHost : `https://${imageHost}`);
    const u = new URL(iconUrl);
    return u.origin === allowed.origin && !u.username && !u.password ? u : null;
  } catch {
    return null;
  }
}

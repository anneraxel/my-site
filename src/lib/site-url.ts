/**
 * The website's public address, used for links Google and social apps see
 * (sitemap, robots.txt, sharing previews, canonical links).
 *
 * Order: NEXT_PUBLIC_SITE_URL (set this once the real domain is live),
 * then Vercel's production address (Vercel provides it automatically),
 * then the local dev address.
 */
export function siteUrl(): URL {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      return new URL(configured);
    } catch {
      // ignore a badly typed value and fall through
    }
  }
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return new URL(`https://${vercel}`);
  return new URL("http://localhost:3000");
}

/** Full address for a path on this site, e.g. absoluteUrl("/products"). */
export function absoluteUrl(path: string): string {
  return new URL(path, siteUrl()).toString();
}

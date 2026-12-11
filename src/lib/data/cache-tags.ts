/**
 * Cache tag names shared by data readers (src/lib/data) and, from Phase 3/4,
 * by publishing actions (src/lib/actions) that call revalidateTag so
 * published changes appear on the live site within seconds.
 */
export const CACHE_TAGS = {
  settings: "settings",
  media: "media",
  menus: "menus",
  catalog: "catalog", // categories and collections
  products: "products",
  pages: "pages",
  redirects: "redirects",
} as const;

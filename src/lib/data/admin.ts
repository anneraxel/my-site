import "server-only";
import { sampleCategories, sampleMedia, samplePages, sampleProducts, sampleTags } from "./sample";

/**
 * Reads for the admin dashboard. Staff see drafts and unpublished items too,
 * so these are never cached for the public site.
 * Phase 3: sample data. Phase 4: Supabase queries (as the signed-in user, so RLS applies).
 */

export interface DashboardCounts {
  products: { total: number; published: number; drafts: number };
  categories: number;
  collections: number;
  media: number;
  pages: { total: number; published: number };
}

export async function getDashboardCounts(): Promise<DashboardCounts> {
  return {
    products: {
      total: sampleProducts.length,
      published: sampleProducts.filter((p) => p.status === "published").length,
      drafts: sampleProducts.filter((p) => p.status === "draft").length,
    },
    categories: sampleCategories.length,
    collections: sampleTags.length,
    media: sampleMedia.length,
    pages: {
      total: samplePages.length,
      published: samplePages.filter((p) => p.status === "published").length,
    },
  };
}

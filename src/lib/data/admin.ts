import "server-only";
import {
  sampleCategories,
  sampleMedia,
  samplePages,
  sampleProductCategories,
  sampleProductImages,
  sampleProductPriceOptions,
  sampleProducts,
  sampleProductSpecs,
  sampleProductTags,
  sampleTags,
} from "./sample";
import type { ContentStatus } from "@/lib/types";
import type { ProductFormValues } from "@/lib/validation/product";
import { priceTiersSchema } from "@/lib/pricing";
import { matchesWordStarts, toWords } from "@/lib/search";
import { toImageData, type ImageData } from "./media";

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

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

export interface AdminProductListItem {
  id: string;
  name: string;
  slug: string;
  code: string;
  status: ContentStatus;
  priceFrom: number | null;
  badge: string;
  category: string;
  cover: ImageData | null;
  updatedAt: string;
}

export interface AdminProductFilters {
  q?: string;
  categoryId?: string;
  status?: ContentStatus;
}

const coverFor = (productId: string): ImageData | null => {
  const first = sampleProductImages
    .filter((i) => i.product_id === productId)
    .sort((a, b) => a.position - b.position)[0];
  const media = first && sampleMedia.find((m) => m.id === first.media_id);
  return media ? toImageData(media, first.alt_text) : null;
};

/** All products (any status) for the admin list, newest edits first. */
export async function getAdminProducts(filters: AdminProductFilters = {}): Promise<AdminProductListItem[]> {
  const words = toWords(filters.q ?? "");
  const inCategory = (productId: string, categoryId: string) => {
    const childIds = sampleCategories.filter((c) => c.parent_id === categoryId).map((c) => c.id);
    return sampleProductCategories.some(
      (pc) => pc.product_id === productId && (pc.category_id === categoryId || childIds.includes(pc.category_id)),
    );
  };

  return sampleProducts
    .filter((p) => !filters.status || p.status === filters.status)
    .filter((p) => !filters.categoryId || inCategory(p.id, filters.categoryId))
    .filter((p) => words.length === 0 || matchesWordStarts(toWords(`${p.name} ${p.code ?? ""} ${p.slug}`), words))
    .map((p) => {
      const primary = sampleProductCategories.find((pc) => pc.product_id === p.id && pc.is_primary);
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        code: p.code ?? "",
        status: p.status,
        priceFrom: p.price_from,
        badge: p.badge ?? "",
        category: sampleCategories.find((c) => c.id === primary?.category_id)?.name ?? "",
        cover: coverFor(p.id),
        updatedAt: p.updated_at,
      };
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.name.localeCompare(b.name, "en", { numeric: true }));
}

export interface AdminProductForm {
  id: string | null; // null = new product
  status: ContentStatus;
  publishedAt: string | null;
  updatedAt: string | null;
  values: ProductFormValues;
}

export const EMPTY_PRODUCT_VALUES: ProductFormValues = {
  name: "",
  slug: "",
  code: "",
  short_description: "",
  description: "",
  price_from: null,
  price_suffix: "/pc",
  min_order_qty: null,
  lead_time: "",
  badge: "",
  is_featured: false,
  seo_title: "",
  seo_description: "",
  categories: [],
  tag_ids: [],
  images: [],
  specs: [],
  price_options: [],
};

/**
 * One product as the edit form needs it.
 * Phase 4: if a draft exists (product_drafts), the form opens the draft instead.
 */
export async function getAdminProduct(id: string): Promise<AdminProductForm | null> {
  const p = sampleProducts.find((row) => row.id === id);
  if (!p) return null;
  const byPosition = <T extends { position: number }>(a: T, b: T) => a.position - b.position;
  return {
    id: p.id,
    status: p.status,
    publishedAt: p.published_at,
    updatedAt: p.updated_at,
    values: {
      name: p.name,
      slug: p.slug,
      code: p.code ?? "",
      short_description: p.short_description,
      description: p.description,
      price_from: p.price_from,
      price_suffix: p.price_suffix,
      min_order_qty: p.min_order_qty,
      lead_time: p.lead_time ?? "",
      badge: p.badge ?? "",
      is_featured: p.is_featured,
      seo_title: p.seo_title ?? "",
      seo_description: p.seo_description ?? "",
      categories: sampleProductCategories
        .filter((pc) => pc.product_id === id)
        .map((pc) => ({ category_id: pc.category_id, is_primary: pc.is_primary })),
      tag_ids: sampleProductTags.filter((pt) => pt.product_id === id).map((pt) => pt.tag_id),
      images: sampleProductImages
        .filter((i) => i.product_id === id)
        .sort(byPosition)
        .map((i) => ({ media_id: i.media_id, alt_text: i.alt_text ?? "" })),
      specs: sampleProductSpecs
        .filter((s) => s.product_id === id)
        .sort(byPosition)
        .map((s) => ({ label: s.label, value: s.value })),
      price_options: sampleProductPriceOptions
        .filter((o) => o.product_id === id)
        .sort(byPosition)
        .map((o) => ({ name: o.name, method: o.method, tiers: priceTiersSchema.parse(o.tiers) })),
    },
  };
}

export interface ProductFormChoices {
  categories: { id: string; name: string; parentName: string | null }[];
  collections: { id: string; name: string }[];
  images: ImageData[];
  /** Used to warn about a web address that another product already uses. */
  takenSlugs: { id: string; slug: string }[];
}

export async function getProductFormChoices(): Promise<ProductFormChoices> {
  const name = (id: string | null) => sampleCategories.find((c) => c.id === id)?.name ?? null;
  return {
    categories: [...sampleCategories]
      .sort((a, b) => a.position - b.position)
      .map((c) => ({ id: c.id, name: c.name, parentName: name(c.parent_id) })),
    collections: sampleTags.map((t) => ({ id: t.id, name: t.name })),
    images: sampleMedia.filter((m) => m.mime_type.startsWith("image/")).map((m) => toImageData(m)),
    takenSlugs: sampleProducts.map((p) => ({ id: p.id, slug: p.slug })),
  };
}

export async function getAdminCategoryFilterChoices(): Promise<{ id: string; name: string }[]> {
  return sampleCategories
    .filter((c) => c.parent_id === null)
    .sort((a, b) => a.position - b.position)
    .map((c) => ({ id: c.id, name: c.name }));
}

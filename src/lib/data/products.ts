import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  sampleCategories,
  sampleMedia,
  sampleProductCategories,
  sampleProductImages,
  sampleProducts,
  sampleProductSpecs,
  sampleProductTags,
  sampleTags,
} from "./sample";
import { CACHE_TAGS } from "./cache-tags";
import { toImageData, type ImageData } from "./media";

export type ProductSort = "featured" | "newest" | "price_asc" | "price_desc" | "name";

export interface ProductSearchParams {
  query?: string | null;
  categorySlug?: string | null; // includes its subcategories
  tagSlug?: string | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  productIds?: string[] | null; // manual selection, kept in the given order
  sort?: ProductSort;
  limit?: number;
  offset?: number;
}

/** What a product card needs (same columns as search_products() returns). */
export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  code: string | null;
  short_description: string;
  price_from: number | null;
  price_suffix: string;
  badge: string | null;
  is_featured: boolean;
  cover: ImageData | null;
  /** Values of the first two specs (e.g. "24 colours", "XS–5XL"), shown as small tags. */
  highlights: string[];
}

export interface ProductSearchResult {
  items: ProductCardData[];
  total: number;
}

/**
 * Published products only, filtered, sorted and paginated.
 * Mirrors public.search_products() in the migration so Phase 4 can call
 * that function with the same parameters (highlights come from product_specs).
 */
export async function searchProducts(params: ProductSearchParams = {}): Promise<ProductSearchResult> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.products, CACHE_TAGS.catalog, CACHE_TAGS.media);

  const { query, categorySlug, tagSlug, minPrice, maxPrice, productIds, sort = "featured" } = params;
  const limit = Math.min(Math.max(params.limit ?? 24, 1), 100);
  const offset = Math.max(params.offset ?? 0, 0);

  let rows = sampleProducts.filter((p) => p.status === "published");

  const q = query?.trim().toLowerCase();
  if (q) {
    const words = q.split(/\s+/);
    rows = rows.filter((p) => {
      const haystack = `${p.name} ${p.code ?? ""} ${p.short_description} ${p.description}`.toLowerCase();
      return words.every((w) => haystack.includes(w));
    });
  }

  if (categorySlug) {
    const cat = sampleCategories.find((c) => c.slug === categorySlug);
    const ids = new Set(
      cat ? [cat.id, ...sampleCategories.filter((c) => c.parent_id === cat.id).map((c) => c.id)] : [],
    );
    rows = rows.filter((p) => sampleProductCategories.some((pc) => pc.product_id === p.id && ids.has(pc.category_id)));
  }

  if (tagSlug) {
    const tag = sampleTags.find((t) => t.slug === tagSlug);
    rows = rows.filter((p) => !!tag && sampleProductTags.some((pt) => pt.product_id === p.id && pt.tag_id === tag.id));
  }

  if (minPrice != null) rows = rows.filter((p) => p.price_from != null && p.price_from >= minPrice);
  if (maxPrice != null) rows = rows.filter((p) => p.price_from != null && p.price_from <= maxPrice);

  if (productIds && productIds.length > 0) {
    const order = new Map(productIds.map((id, i) => [id, i]));
    rows = rows.filter((p) => order.has(p.id)).sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  } else {
    const byFeatured = (a: (typeof rows)[number], b: (typeof rows)[number]) =>
      Number(b.is_featured) - Number(a.is_featured) || a.sort_order - b.sort_order || a.name.localeCompare(b.name);
    const priceOrNull = (v: number | null, dir: 1 | -1) => (v == null ? Infinity : v * dir);
    rows = [...rows].sort((a, b) => {
      switch (sort) {
        case "price_asc":
          return priceOrNull(a.price_from, 1) - priceOrNull(b.price_from, 1) || byFeatured(a, b);
        case "price_desc":
          return priceOrNull(a.price_from, -1) - priceOrNull(b.price_from, -1) || byFeatured(a, b);
        case "newest":
          return (b.published_at ?? "").localeCompare(a.published_at ?? "") || byFeatured(a, b);
        case "name":
          return a.name.localeCompare(b.name, undefined, { numeric: true });
        default:
          return byFeatured(a, b);
      }
    });
  }

  const total = rows.length;
  const items = rows.slice(offset, offset + limit).map((p): ProductCardData => {
    const coverRow = sampleProductImages
      .filter((i) => i.product_id === p.id)
      .sort((a, b) => a.position - b.position)[0];
    const media = coverRow ? sampleMedia.find((m) => m.id === coverRow.media_id) : undefined;
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      code: p.code,
      short_description: p.short_description,
      price_from: p.price_from,
      price_suffix: p.price_suffix,
      badge: p.badge,
      is_featured: p.is_featured,
      cover: media ? toImageData(media, coverRow.alt_text || p.name) : null,
      highlights: sampleProductSpecs
        .filter((sp) => sp.product_id === p.id)
        .sort((a, b) => a.position - b.position)
        .slice(0, 2)
        .map((sp) => sp.value),
    };
  });

  return { items, total };
}

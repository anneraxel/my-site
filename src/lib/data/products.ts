import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  sampleCategories,
  sampleMedia,
  sampleProductCategories,
  sampleProductImages,
  sampleProductPriceOptions,
  sampleProducts,
  sampleProductSpecs,
  sampleProductTags,
  sampleTags,
} from "./sample";
import { CACHE_TAGS } from "./cache-tags";
import { toImageData, type ImageData } from "./media";
import { priceTiersSchema, type PriceTier } from "@/lib/pricing";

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

export interface PriceOption {
  id: string;
  name: string;
  method: string;
  image: ImageData | null;
  tiers: PriceTier[];
}

/** Everything the product detail page (/products/[slug]) shows. */
export interface ProductPageData {
  id: string;
  name: string;
  slug: string;
  code: string | null;
  short_description: string;
  /** Raw HTML from the editor: always pass through sanitizeRichText before rendering. */
  description: string;
  price_from: number | null;
  price_suffix: string;
  min_order_qty: number | null;
  lead_time: string | null;
  badge: string | null;
  seo_title: string | null;
  seo_description: string | null;
  images: ImageData[];
  specs: { label: string; value: string }[];
  /** Instant price quote options (empty = no price table, visitors request a quote). */
  priceOptions: PriceOption[];
  /** Primary category and its parent, for breadcrumbs. */
  category: { name: string; href: string } | null;
  parentCategory: { name: string; href: string } | null;
}

/** A published product by slug, with pictures, specs and its primary category. */
export async function getProductBySlug(slug: string): Promise<ProductPageData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.products, CACHE_TAGS.catalog, CACHE_TAGS.media);

  const p = sampleProducts.find((row) => row.slug === slug && row.status === "published");
  if (!p) return null;

  const images = sampleProductImages
    .filter((i) => i.product_id === p.id)
    .sort((a, b) => a.position - b.position)
    .flatMap((i) => {
      const media = sampleMedia.find((m) => m.id === i.media_id);
      return media ? [toImageData(media, i.alt_text || p.name)] : [];
    });

  const primaryLink = sampleProductCategories.find((pc) => pc.product_id === p.id && pc.is_primary);
  const cat = primaryLink ? sampleCategories.find((c) => c.id === primaryLink.category_id && c.is_visible) : undefined;
  const parent = cat?.parent_id ? sampleCategories.find((c) => c.id === cat.parent_id && c.is_visible) : undefined;

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    code: p.code,
    short_description: p.short_description,
    description: p.description,
    price_from: p.price_from,
    price_suffix: p.price_suffix,
    min_order_qty: p.min_order_qty,
    lead_time: p.lead_time,
    badge: p.badge,
    seo_title: p.seo_title,
    seo_description: p.seo_description,
    images,
    specs: sampleProductSpecs
      .filter((sp) => sp.product_id === p.id)
      .sort((a, b) => a.position - b.position)
      .map(({ label, value }) => ({ label, value })),
    priceOptions: sampleProductPriceOptions
      .filter((o) => o.product_id === p.id)
      .sort((a, b) => a.position - b.position)
      .map((o) => {
        const media = o.image_id ? sampleMedia.find((m) => m.id === o.image_id) : undefined;
        return {
          id: o.id,
          name: o.name,
          method: o.method,
          image: media ? toImageData(media) : null,
          tiers: priceTiersSchema.parse(o.tiers),
        };
      })
      .filter((o) => o.tiers.length > 0),
    category: cat ? { name: cat.name, href: `/category/${cat.slug}` } : null,
    parentCategory: parent ? { name: parent.name, href: `/category/${parent.slug}` } : null,
  };
}

/** Product slugs to pre-build at deploy time. */
export async function getAllProductSlugs(): Promise<string[]> {
  return sampleProducts.filter((p) => p.status === "published").map((p) => p.slug);
}

/** What the enquiry list needs for each product (published products only). */
export interface EnquiryProductData {
  id: string;
  name: string;
  slug: string;
  cover: ImageData | null;
  lead_time: string | null;
  priceOptions: { id: string; name: string; method: string; tiers: PriceTier[] }[];
}

export async function getProductsForEnquiry(ids: string[]): Promise<EnquiryProductData[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.products, CACHE_TAGS.media);

  const wanted = new Set(ids);
  return sampleProducts
    .filter((p) => wanted.has(p.id) && p.status === "published")
    .map((p) => {
      const coverRow = sampleProductImages
        .filter((i) => i.product_id === p.id)
        .sort((a, b) => a.position - b.position)[0];
      const media = coverRow ? sampleMedia.find((m) => m.id === coverRow.media_id) : undefined;
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        cover: media ? toImageData(media, coverRow.alt_text || p.name) : null,
        lead_time: p.lead_time,
        priceOptions: sampleProductPriceOptions
          .filter((o) => o.product_id === p.id)
          .sort((a, b) => a.position - b.position)
          .map((o) => ({ id: o.id, name: o.name, method: o.method, tiers: priceTiersSchema.parse(o.tiers) })),
      };
    });
}

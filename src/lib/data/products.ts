import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "./cache-tags";
import { getPublicData, type PublicData } from "./source";
import { toImageData, type ImageData } from "./media";
import { priceTiersSchema, type PriceTier } from "@/lib/pricing";
import { matchesWordStarts, MIN_SUGGEST_LENGTH, toWords } from "@/lib/search";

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
  /** The product's second picture, shown when the mouse is over the card (null = no second picture). */
  hoverImage: ImageData | null;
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
  const d = await getPublicData();

  const { query, categorySlug, tagSlug, minPrice, maxPrice, productIds, sort = "featured" } = params;
  const limit = Math.min(Math.max(params.limit ?? 24, 1), 100);
  const offset = Math.max(params.offset ?? 0, 0);

  let rows = d.products.filter((p) => p.status === "published");

  const queryWords = toWords(query ?? "");
  if (queryWords.length > 0) {
    rows = rows.filter((p) => matchesWordStarts(searchWordsFor(d, p.id), queryWords));
  }

  if (categorySlug) {
    const cat = d.categories.find((c) => c.slug === categorySlug);
    const ids = new Set(
      cat ? [cat.id, ...d.categories.filter((c) => c.parent_id === cat.id).map((c) => c.id)] : [],
    );
    rows = rows.filter((p) => d.productCategories.some((pc) => pc.product_id === p.id && ids.has(pc.category_id)));
  }

  if (tagSlug) {
    const tag = d.tags.find((t) => t.slug === tagSlug);
    rows = rows.filter((p) => !!tag && d.productTags.some((pt) => pt.product_id === p.id && pt.tag_id === tag.id));
  }

  if (minPrice != null) rows = rows.filter((p) => p.price_from != null && p.price_from >= minPrice);
  if (maxPrice != null) rows = rows.filter((p) => p.price_from != null && p.price_from <= maxPrice);

  if (productIds && productIds.length > 0) {
    const order = new Map(productIds.map((id, i) => [id, i]));
    rows = rows.filter((p) => order.has(p.id)).sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  } else {
    // The usual order: the Sort number from the admin products list decides; Featured
    // products go first only among products with the same number, then A–Z.
    const byFeatured = (a: (typeof rows)[number], b: (typeof rows)[number]) =>
      a.sort_order - b.sort_order ||
      Number(b.is_featured) - Number(a.is_featured) ||
      a.name.localeCompare(b.name, "en", { numeric: true });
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
          // When searching, products whose name matches come first (e.g. "pol": polo shirts before polyester tees).
          if (queryWords.length > 0) {
            const an = Number(matchesWordStarts(toWords(a.name), queryWords));
            const bn = Number(matchesWordStarts(toWords(b.name), queryWords));
            if (an !== bn) return bn - an;
          }
          return byFeatured(a, b);
      }
    });
  }

  const total = rows.length;
  const items = rows.slice(offset, offset + limit).map((p): ProductCardData => {
    const [coverRow, secondRow] = d.productImages
      .filter((i) => i.product_id === p.id)
      .sort((a, b) => a.position - b.position);
    const media = coverRow ? d.media.find((m) => m.id === coverRow.media_id) : undefined;
    const secondMedia = secondRow ? d.media.find((m) => m.id === secondRow.media_id) : undefined;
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
      hoverImage: secondMedia ? toImageData(secondMedia, "") : null,
      highlights: d.productSpecs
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
  const d = await getPublicData();

  const p = d.products.find((row) => row.slug === slug && row.status === "published");
  if (!p) return null;

  const images = d.productImages
    .filter((i) => i.product_id === p.id)
    .sort((a, b) => a.position - b.position)
    .flatMap((i) => {
      const media = d.media.find((m) => m.id === i.media_id);
      return media ? [toImageData(media, i.alt_text || p.name)] : [];
    });

  const primaryLink = d.productCategories.find((pc) => pc.product_id === p.id && pc.is_primary);
  const cat = primaryLink ? d.categories.find((c) => c.id === primaryLink.category_id && c.is_visible) : undefined;
  const parent = cat?.parent_id ? d.categories.find((c) => c.id === cat.parent_id && c.is_visible) : undefined;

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
    specs: d.productSpecs
      .filter((sp) => sp.product_id === p.id)
      .sort((a, b) => a.position - b.position)
      .map(({ label, value }) => ({ label, value })),
    priceOptions: d.productPriceOptions
      .filter((o) => o.product_id === p.id)
      .sort((a, b) => a.position - b.position)
      .map((o) => {
        const media = o.image_id ? d.media.find((m) => m.id === o.image_id) : undefined;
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
  const d = await getPublicData();
  return d.products.filter((p) => p.status === "published").map((p) => p.slug);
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
  const d = await getPublicData();

  const wanted = new Set(ids);
  return d.products
    .filter((p) => wanted.has(p.id) && p.status === "published")
    .map((p) => {
      const coverRow = d.productImages
        .filter((i) => i.product_id === p.id)
        .sort((a, b) => a.position - b.position)[0];
      const media = coverRow ? d.media.find((m) => m.id === coverRow.media_id) : undefined;
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        cover: media ? toImageData(media, coverRow.alt_text || p.name) : null,
        lead_time: p.lead_time,
        priceOptions: d.productPriceOptions
          .filter((o) => o.product_id === p.id)
          .sort((a, b) => a.position - b.position)
          .map((o) => ({ id: o.id, name: o.name, method: o.method, tiers: priceTiersSchema.parse(o.tiers) })),
      };
    });
}

/** Words a product can be found by: name, code, short description, specs and category names. */
function searchWordsFor(d: PublicData, productId: string): string[] {
  const p = d.products.find((row) => row.id === productId);
  if (!p) return [];
  const categoryNames = d.productCategories
    .filter((pc) => pc.product_id === productId)
    .map((pc) => d.categories.find((c) => c.id === pc.category_id && c.is_visible)?.name ?? "");
  const specs = d.productSpecs.filter((sp) => sp.product_id === productId).map((sp) => sp.value);
  return toWords([p.name, p.code ?? "", p.short_description, ...specs, ...categoryNames].join(" "));
}

export interface SearchSuggestions {
  /** Words and phrases that start with what was typed, e.g. "polo shirts", "polyester". */
  terms: string[];
  categories: { name: string; href: string }[];
  products: { name: string; href: string; image: ImageData | null; price_from: number | null }[];
}

/** Suggestions for the search box (only from 3 letters, published and visible items only). */
export async function getSearchSuggestions(query: string): Promise<SearchSuggestions> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.products, CACHE_TAGS.catalog, CACHE_TAGS.media);
  const d = await getPublicData();

  const typed = toWords(query).join(" ");
  const empty = { terms: [], categories: [], products: [] };
  if (typed.length < MIN_SUGGEST_LENGTH) return empty;
  const queryWords = typed.split(" ");

  const published = d.products.filter((p) => p.status === "published");
  const categories = d.categories.filter((c) => c.is_visible);

  // Words and short phrases people could search for.
  const vocabulary = new Set<string>();
  const addPhrases = (text: string) => {
    const words = toWords(text).filter((w) => !/^\d+$/.test(w)); // "Polo Shirt 1" -> "polo shirt"
    for (let i = 0; i < words.length; i++) {
      vocabulary.add(words[i]);
      if (i + 1 < words.length) vocabulary.add(`${words[i]} ${words[i + 1]}`);
    }
  };
  categories.forEach((c) => addPhrases(c.name));
  published.forEach((p) => {
    addPhrases(p.name);
    d.productSpecs.filter((sp) => sp.product_id === p.id && sp.label === "Material").forEach((sp) => addPhrases(sp.value));
  });
  const terms = [...vocabulary]
    .filter((term) => term.startsWith(typed) && term.length >= MIN_SUGGEST_LENGTH)
    .sort((a, b) => a.split(" ").length - b.split(" ").length || a.length - b.length || a.localeCompare(b))
    .slice(0, 6);

  const matchedCategories = categories
    .filter((c) => matchesWordStarts(toWords(c.name), queryWords))
    .slice(0, 4)
    .map((c) => ({ name: c.name, href: `/category/${c.slug}` }));

  const products = published
    .filter((p) => matchesWordStarts(searchWordsFor(d, p.id), queryWords))
    .sort((a, b) => {
      // Products whose name matches come first.
      const an = Number(matchesWordStarts(toWords(a.name), queryWords));
      const bn = Number(matchesWordStarts(toWords(b.name), queryWords));
      return bn - an || a.sort_order - b.sort_order || Number(b.is_featured) - Number(a.is_featured);
    })
    .slice(0, 5)
    .map((p) => {
      const coverRow = d.productImages
        .filter((i) => i.product_id === p.id)
        .sort((a, b) => a.position - b.position)[0];
      const media = coverRow ? d.media.find((m) => m.id === coverRow.media_id) : undefined;
      return {
        name: p.name,
        href: `/products/${p.slug}`,
        image: media ? toImageData(media, "") : null,
        price_from: p.price_from,
      };
    });

  return { terms, categories: matchedCategories, products };
}

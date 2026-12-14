import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "./cache-tags";
import { getPublicData, type PublicData } from "./source";
import { toImageData, type ImageData } from "./media";

export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
  href: string;
  image: ImageData | null;
  /** Published products in this category and its subcategories. */
  productCount: number;
}

function countProducts(d: PublicData, categoryId: string): number {
  const ids = new Set([categoryId, ...d.categories.filter((c) => c.parent_id === categoryId).map((c) => c.id)]);
  const published = new Set(d.products.filter((p) => p.status === "published").map((p) => p.id));
  const productIds = new Set(
    d.productCategories.filter((pc) => ids.has(pc.category_id) && published.has(pc.product_id)).map((pc) => pc.product_id),
  );
  return productIds.size;
}

/** Visible categories by id, in the order given (for the category_grid section). */
export async function getCategorySummaries(ids: string[]): Promise<CategorySummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.catalog, CACHE_TAGS.products, CACHE_TAGS.media);
  const d = await getPublicData();

  return ids.flatMap((id) => {
    const cat = d.categories.find((c) => c.id === id && c.is_visible);
    if (!cat) return [];
    const media = cat.image_id ? d.media.find((m) => m.id === cat.image_id) : undefined;
    return [
      {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        href: `/category/${cat.slug}`,
        image: media ? toImageData(media) : null,
        productCount: countProducts(d, cat.id),
      },
    ];
  });
}

/** Link target for a visible category or collection ("See more" links). */
export async function getCollectionLink(
  kind: "tag" | "category",
  id: string,
): Promise<{ name: string; slug: string; href: string } | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.catalog);
  const d = await getPublicData();

  if (kind === "tag") {
    const tag = d.tags.find((t) => t.id === id && t.is_visible);
    return tag ? { name: tag.name, slug: tag.slug, href: `/collections/${tag.slug}` } : null;
  }
  const cat = d.categories.find((c) => c.id === id && c.is_visible);
  return cat ? { name: cat.name, slug: cat.slug, href: `/category/${cat.slug}` } : null;
}


export interface CollectionPageData {
  id: string;
  name: string;
  slug: string;
  description: string;
  layout: "grid" | "ranked";
  seo_title: string | null;
  seo_description: string | null;
}

/** A visible collection (tag) by slug, for /collections/[slug]. */
export async function getCollectionBySlug(slug: string): Promise<CollectionPageData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.catalog);
  const d = await getPublicData();

  const tag = d.tags.find((t) => t.slug === slug && t.is_visible);
  if (!tag) return null;
  return {
    id: tag.id,
    name: tag.name,
    slug: tag.slug,
    description: tag.description,
    layout: tag.layout,
    seo_title: tag.seo_title,
    seo_description: tag.seo_description,
  };
}

export interface CategoryPageData {
  id: string;
  name: string;
  slug: string;
  description: string;
  seo_title: string | null;
  seo_description: string | null;
  image: ImageData | null;
  parent: { name: string; href: string } | null;
  subcategories: CategorySummary[];
}

/** A visible category by slug, with its parent and subcategories, for /category/[slug]. */
export async function getCategoryBySlug(slug: string): Promise<CategoryPageData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.catalog, CACHE_TAGS.products, CACHE_TAGS.media);
  const d = await getPublicData();

  const cat = d.categories.find((c) => c.slug === slug && c.is_visible);
  if (!cat) return null;
  const parentRow = cat.parent_id ? d.categories.find((c) => c.id === cat.parent_id && c.is_visible) : undefined;
  const childIds = d.categories
    .filter((c) => c.parent_id === cat.id && c.is_visible)
    .sort((a, b) => a.position - b.position)
    .map((c) => c.id);
  const media = cat.image_id ? d.media.find((m) => m.id === cat.image_id) : undefined;

  return {
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    description: cat.description,
    seo_title: cat.seo_title,
    seo_description: cat.seo_description,
    image: media ? toImageData(media) : null,
    parent: parentRow ? { name: parentRow.name, href: `/category/${parentRow.slug}` } : null,
    subcategories: await getCategorySummaries(childIds),
  };
}

/** Slugs to pre-build at deploy time. */
export async function getAllCategorySlugs(): Promise<string[]> {
  const d = await getPublicData();
  return d.categories.filter((c) => c.is_visible).map((c) => c.slug);
}

export async function getAllCollectionSlugs(): Promise<string[]> {
  const d = await getPublicData();
  return d.tags.filter((t) => t.is_visible).map((t) => t.slug);
}

/**
 * Visible categories in menu order, for the "one row per category" section.
 * level "main": top-level categories; "sub": subcategories, grouped by their parent's order.
 */
export async function getCategoriesForRows(level: "main" | "sub"): Promise<{ id: string; name: string }[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.catalog);
  const d = await getPublicData();

  const visible = d.categories.filter((c) => c.is_visible);
  const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;
  const parents = visible.filter((c) => c.parent_id === null).sort(byPosition);
  const rows =
    level === "main"
      ? parents
      : parents.flatMap((parent) => visible.filter((c) => c.parent_id === parent.id).sort(byPosition));
  return rows.map((c) => ({ id: c.id, name: c.name }));
}

export interface CategoryFilterOption {
  slug: string;
  name: string;
  /** Published products in this category (and its subcategories). */
  count: number;
  children: { slug: string; name: string; count: number }[];
}

/** Main categories with their subcategories, for the /products filter. Empty ones are left out. */
export async function getCategoryFilterOptions(): Promise<CategoryFilterOption[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.catalog, CACHE_TAGS.products);
  const d = await getPublicData();

  const visible = d.categories.filter((c) => c.is_visible);
  const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;
  return visible
    .filter((c) => c.parent_id === null)
    .sort(byPosition)
    .map((parent) => ({
      slug: parent.slug,
      name: parent.name,
      count: countProducts(d, parent.id),
      children: visible
        .filter((c) => c.parent_id === parent.id)
        .sort(byPosition)
        .map((c) => ({ slug: c.slug, name: c.name, count: countProducts(d, c.id) }))
        .filter((c) => c.count > 0),
    }))
    .filter((c) => c.count > 0);
}

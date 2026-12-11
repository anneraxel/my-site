import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { sampleCategories, sampleMedia, sampleProductCategories, sampleProducts, sampleTags } from "./sample";
import { CACHE_TAGS } from "./cache-tags";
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

function countProducts(categoryId: string): number {
  const ids = new Set([categoryId, ...sampleCategories.filter((c) => c.parent_id === categoryId).map((c) => c.id)]);
  const published = new Set(sampleProducts.filter((p) => p.status === "published").map((p) => p.id));
  const productIds = new Set(
    sampleProductCategories.filter((pc) => ids.has(pc.category_id) && published.has(pc.product_id)).map((pc) => pc.product_id),
  );
  return productIds.size;
}

/** Visible categories by id, in the order given (for the category_grid section). */
export async function getCategorySummaries(ids: string[]): Promise<CategorySummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.catalog, CACHE_TAGS.products, CACHE_TAGS.media);

  return ids.flatMap((id) => {
    const cat = sampleCategories.find((c) => c.id === id && c.is_visible);
    if (!cat) return [];
    const media = cat.image_id ? sampleMedia.find((m) => m.id === cat.image_id) : undefined;
    return [
      {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        href: `/category/${cat.slug}`,
        image: media ? toImageData(media) : null,
        productCount: countProducts(cat.id),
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

  if (kind === "tag") {
    const tag = sampleTags.find((t) => t.id === id && t.is_visible);
    return tag ? { name: tag.name, slug: tag.slug, href: `/collections/${tag.slug}` } : null;
  }
  const cat = sampleCategories.find((c) => c.id === id && c.is_visible);
  return cat ? { name: cat.name, slug: cat.slug, href: `/category/${cat.slug}` } : null;
}


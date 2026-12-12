import type { MetadataRoute } from "next";
import { getAllCategorySlugs, getAllCollectionSlugs } from "@/lib/data/catalog";
import { getPublishedPage, getPublishedPageSlugs } from "@/lib/data/pages";
import { getAllProductSlugs } from "@/lib/data/products";
import { absoluteUrl } from "@/lib/site-url";

/**
 * /sitemap.xml: every public page, so Google can find them.
 * Built from the same data as the site, so new products, categories and
 * pages appear here automatically.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pageSlugs, categorySlugs, collectionSlugs, productSlugs] = await Promise.all([
    getPublishedPageSlugs(),
    getAllCategorySlugs(),
    getAllCollectionSlugs(),
    getAllProductSlugs(),
  ]);

  // Leave out pages that have no sections yet ("This page is being prepared").
  const pages = await Promise.all(pageSlugs.map((slug) => getPublishedPage(slug)));
  const readyPages = pages.flatMap((p) => (p && p.blocks.length > 0 ? [p.slug] : []));

  const entry = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({
    url: absoluteUrl(path),
    priority,
  });

  return [
    entry("/", 1),
    entry("/products", 0.9),
    ...categorySlugs.map((slug) => entry(`/category/${slug}`, 0.8)),
    ...productSlugs.map((slug) => entry(`/products/${slug}`, 0.7)),
    ...collectionSlugs.map((slug) => entry(`/collections/${slug}`, 0.6)),
    ...readyPages.map((slug) => entry(`/${slug}`, 0.5)),
  ];
}

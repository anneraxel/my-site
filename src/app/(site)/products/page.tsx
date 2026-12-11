import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedPage } from "@/lib/data/pages";
import { RenderBlocks } from "@/components/sections/render-blocks";
import { CatalogLayout } from "@/components/site/catalog-layout";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPage("products");
  if (!page) return {};
  return { title: page.seo_title || page.title, description: page.seo_description || undefined };
}

/**
 * /products: the "products" page's sections (intro, Best Sellers, New Arrivals
 * and one row per category) with the catalogue sidebar, like the reference.
 * Search, filters and sorting are not built yet (see PROJECT_PLAN.md).
 */
export default async function ProductsPage() {
  const page = await getPublishedPage("products");
  if (!page) notFound();

  return (
    <CatalogLayout
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: page.title },
      ]}
    >
      <RenderBlocks blocks={page.blocks} />
    </CatalogLayout>
  );
}

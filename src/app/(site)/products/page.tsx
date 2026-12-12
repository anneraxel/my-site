import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCategoryFilterOptions } from "@/lib/data/catalog";
import { getPublishedPage } from "@/lib/data/pages";
import { searchProducts } from "@/lib/data/products";
import { getSiteSettings } from "@/lib/data/settings";
import { RenderBlocks } from "@/components/sections/render-blocks";
import { CatalogLayout, CatalogSkeleton } from "@/components/site/catalog-layout";
import { ProductFilters } from "@/components/site/product-filters";
import { parseSort } from "@/lib/product-sort";
import { ProductList } from "@/components/site/product-list";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPage("products");
  if (!page) return {};
  return {
    title: page.seo_title || page.title,
    description: page.seo_description || undefined,
    // Filtered and sorted versions (?category=…&sort=…) all point Google to the main page.
    alternates: { canonical: "/products" },
  };
}

/**
 * /products: the "products" page's intro, then category buttons and a sort menu.
 * With no filter it shows the page's sections (Best Sellers, New Arrivals,
 * a row per category); with a category or sort chosen it shows a product grid.
 */
export default function ProductsPage(props: PageProps<"/products">) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <ProductsContent searchParams={props.searchParams} />
    </Suspense>
  );
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function ProductsContent({ searchParams }: Pick<PageProps<"/products">, "searchParams">) {
  const params = await searchParams;
  const [page, options, settings] = await Promise.all([
    getPublishedPage("products"),
    getCategoryFilterOptions(),
    getSiteSettings(),
  ]);
  if (!page) notFound();

  // Only accept known values from the address bar.
  const requested = first(params.category);
  const allSlugs = options.flatMap((o) => [o.slug, ...o.children.map((c) => c.slug)]);
  const category = allSlugs.includes(requested) ? requested : null;
  const sort = parseSort(first(params.sort));
  const filtering = category !== null || sort !== "featured";

  const intro = page.blocks[0]?.type === "rich_text" ? page.blocks.slice(0, 1) : [];
  const rest = page.blocks.slice(intro.length);
  const categoryName =
    options.flatMap((o) => [o, ...o.children]).find((c) => c.slug === category)?.name ?? "All products";

  const results = filtering ? await searchProducts({ categorySlug: category, sort, limit: 100 }) : null;

  return (
    <CatalogLayout breadcrumbs={[{ label: "Home", href: "/" }, { label: page.title }]}>
      <RenderBlocks blocks={intro} />
      <ProductFilters options={options} category={category} sort={sort} />
      {results ? (
        <section aria-label={categoryName} className="space-y-4">
          <h2 className="font-heading text-xl font-bold text-foreground sm:text-2xl">
            {categoryName} <span className="text-primary">({results.total})</span>
          </h2>
          <ProductList products={results.items} currency={settings.currency} />
        </section>
      ) : (
        <RenderBlocks blocks={rest} titleTaken={intro.length > 0} />
      )}
    </CatalogLayout>
  );
}

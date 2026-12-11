import type { Metadata } from "next";
import { Suspense } from "react";
import { searchProducts } from "@/lib/data/products";
import { getSiteSettings } from "@/lib/data/settings";
import { CatalogLayout, CatalogSkeleton } from "@/components/site/catalog-layout";
import { ProductList } from "@/components/site/product-list";

export const metadata: Metadata = {
  title: "Search",
  robots: { index: false, follow: true }, // search result pages shouldn't appear in Google
};

/** /search?q=…: products whose words start with the words typed. */
export default function SearchPage(props: PageProps<"/search">) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <SearchResults searchParams={props.searchParams} />
    </Suspense>
  );
}

async function SearchResults({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const raw = (await searchParams).q;
  const query = (Array.isArray(raw) ? raw[0] : raw ?? "").trim().slice(0, 100);

  const [{ items, total }, settings] = await Promise.all([
    query ? searchProducts({ query, limit: 100 }) : Promise.resolve({ items: [], total: 0 }),
    getSiteSettings(),
  ]);

  return (
    <CatalogLayout breadcrumbs={[{ label: "Home", href: "/" }, { label: "Search" }]}>
      <section>
        <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
          {query ? <>Search results for “{query}”</> : "Search products"}
        </h1>
        <p className="mt-2 text-muted">
          {query
            ? `${total} product${total === 1 ? "" : "s"} found`
            : "Type what you're looking for in the search box above, e.g. polo, sticker or tote."}
        </p>
      </section>
      {query && (
        <ProductList
          products={items}
          currency={settings.currency}
          emptyTitle="No matching products"
          emptyText="Try a shorter or different word, or tell us what you need and we'll find it for you."
        />
      )}
    </CatalogLayout>
  );
}

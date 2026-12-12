import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAllCollectionSlugs, getCollectionBySlug } from "@/lib/data/catalog";
import { searchProducts } from "@/lib/data/products";
import { getSiteSettings } from "@/lib/data/settings";
import { CatalogIntro, CatalogLayout, CatalogSkeleton } from "@/components/site/catalog-layout";
import { ProductList } from "@/components/site/product-list";

export async function generateStaticParams() {
  return (await getAllCollectionSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);
  if (!collection) return {};
  return {
    title: collection.seo_title || collection.name,
    description: collection.seo_description || collection.description || undefined,
    alternates: { canonical: `/collections/${collection.slug}` },
  };
}

/** /collections/[slug]: e.g. Best Sellers (numbered list) or New Arrivals (grid). */
export default function CollectionPage(props: PageProps<"/collections/[slug]">) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CollectionContent params={props.params} />
    </Suspense>
  );
}

async function CollectionContent({ params }: Pick<PageProps<"/collections/[slug]">, "params">) {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);
  if (!collection) notFound();

  const ranked = collection.layout === "ranked";
  const [{ items }, settings] = await Promise.all([
    // Ranked lists are ordered by the product order set in the admin ("featured");
    // pagination arrives with the /products page.
    searchProducts({ tagSlug: collection.slug, sort: "featured", limit: 100 }),
    getSiteSettings(),
  ]);

  return (
    <CatalogLayout
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Products", href: "/products" },
        { label: collection.name },
      ]}
    >
      <CatalogIntro title={collection.name} intro={collection.description} />
      <ProductList products={items} currency={settings.currency} layout={ranked ? "ranked" : "grid"} />
    </CatalogLayout>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAllCategorySlugs, getCategoryBySlug } from "@/lib/data/catalog";
import { searchProducts } from "@/lib/data/products";
import { getSiteSettings } from "@/lib/data/settings";
import { CatalogIntro, CatalogLayout, CatalogSkeleton } from "@/components/site/catalog-layout";
import { CategoryCircles } from "@/components/site/category-circles";
import { ProductList } from "@/components/site/product-list";
import { SectionCard } from "@/components/ui/section-card";

export async function generateStaticParams() {
  return (await getAllCategorySlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) return {};
  return {
    title: category.seo_title || category.name,
    description: category.seo_description || category.description || undefined,
    alternates: { canonical: `/category/${category.slug}` },
  };
}

/** /category/[slug]: products in the category and its subcategories. */
export default function CategoryPage(props: PageProps<"/category/[slug]">) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CategoryContent params={props.params} />
    </Suspense>
  );
}

async function CategoryContent({ params }: Pick<PageProps<"/category/[slug]">, "params">) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const [{ items }, settings] = await Promise.all([
    // Pagination, filters and sorting arrive with the /products page.
    searchProducts({ categorySlug: category.slug, sort: "featured", limit: 100 }),
    getSiteSettings(),
  ]);

  return (
    <CatalogLayout
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Products", href: "/products" },
        ...(category.parent ? [{ label: category.parent.name, href: category.parent.href }] : []),
        { label: category.name },
      ]}
    >
      <CatalogIntro title={category.name} intro={category.description} />
      {category.subcategories.length > 0 && (
        <SectionCard aria-label={`Types of ${category.name}`}>
          <CategoryCircles categories={category.subcategories} />
        </SectionCard>
      )}
      <ProductList products={items} currency={settings.currency} />
    </CatalogLayout>
  );
}

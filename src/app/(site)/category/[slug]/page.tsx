import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAllCategorySlugs, getCategoryBySlug, type CategoryPageData } from "@/lib/data/catalog";
import { searchProducts, type ProductCardData } from "@/lib/data/products";
import { getSiteSettings } from "@/lib/data/settings";
import { CatalogIntro, CatalogLayout, CatalogSkeleton } from "@/components/site/catalog-layout";
import { CategoryCircles } from "@/components/site/category-circles";
import { ProductList } from "@/components/site/product-list";
import { ProductRow } from "@/components/site/product-row";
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

/**
 * /category/[slug]: products in the category and its subcategories.
 * A main category with subcategories shows one row per subcategory (a few
 * products and "See More"); a category without subcategories shows all its products.
 */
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
      {category.subcategories.length > 0 ? (
        <SubcategoryRows category={category} allItems={items} currency={settings.currency} />
      ) : (
        <ProductList products={items} currency={settings.currency} />
      )}
    </CatalogLayout>
  );
}

/** One row per subcategory, then any products that are only in the main category. */
async function SubcategoryRows({ category, allItems, currency }: { category: CategoryPageData; allItems: ProductCardData[]; currency: string }) {
  const rows = await Promise.all(
    category.subcategories.map(async (sub) => ({
      sub,
      result: await searchProducts({ categorySlug: sub.slug, sort: "featured", limit: 100 }),
    })),
  );
  const inASubcategory = new Set(rows.flatMap((r) => r.result.items.map((p) => p.id)));
  const others = allItems.filter((p) => !inASubcategory.has(p.id));
  const withProducts = rows.filter((r) => r.result.total > 0);

  if (withProducts.length === 0 && others.length === 0) return <ProductList products={[]} currency={currency} />;

  return (
    <>
      {withProducts.map(({ sub, result }) => (
        <ProductRow
          key={sub.id}
          heading={sub.name}
          count={result.total}
          seeMore={{ href: sub.href, label: "See More" }}
          products={result.items}
          currency={currency}
          oneRow
        />
      ))}
      {others.length > 0 && <ProductRow heading={`More ${category.name}`} count={others.length} products={others} currency={currency} />}
    </>
  );
}

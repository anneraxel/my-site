import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPublishedPage, getPublishedPageSlugs, PAGES_WITH_OWN_ROUTE } from "@/lib/data/pages";
import { RenderBlocks } from "@/components/sections/render-blocks";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { CatalogSkeleton } from "@/components/site/catalog-layout";
import { Container } from "@/components/ui/container";

const ownRoute: readonly string[] = PAGES_WITH_OWN_ROUTE;

export async function generateStaticParams() {
  return (await getPublishedPageSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const page = ownRoute.includes(slug) ? null : await getPublishedPage(slug);
  if (!page) return {};
  return {
    title: page.seo_title || page.title,
    description: page.seo_description || undefined,
    alternates: { canonical: `/${page.slug}` },
  };
}

/** Any other published page built from sections: /how-to-order, /reviews, /about-us … */
export default function CmsPage(props: PageProps<"/[slug]">) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CmsContent params={props.params} />
    </Suspense>
  );
}

async function CmsContent({ params }: Pick<PageProps<"/[slug]">, "params">) {
  const { slug } = await params;
  const page = ownRoute.includes(slug) ? null : await getPublishedPage(slug);
  if (!page) notFound();

  // Use the page title as the main heading unless the first section already has one.
  const first = page.blocks[0];
  const hasOwnTitle = first?.type === "rich_text" && first.props.heading !== "";

  return (
    <div className="bg-surface">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: page.title }]} />
      <Container className="space-y-6 py-6 lg:py-8">
        {!hasOwnTitle && (
          <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">{page.title}</h1>
        )}
        {page.blocks.length > 0 ? (
          <RenderBlocks blocks={page.blocks} />
        ) : (
          <p className="text-muted">This page is being prepared. Please check back soon.</p>
        )}
      </Container>
    </div>
  );
}

import { notFound } from "next/navigation";
import { getPublishedPage } from "@/lib/data/pages";
import { RenderBlocks } from "@/components/sections/render-blocks";
import { CatalogLayout } from "@/components/site/catalog-layout";

/**
 * Homepage: the "home" page's sections, with the catalogue sidebar on the
 * left on large screens (layout Rachelle chose, modelled on the reference).
 */
export default async function HomePage() {
  const page = await getPublishedPage("home");
  if (!page) notFound();

  // Banners at the start of the page span the full width, edge to edge, above the sidebar.
  const firstOther = page.blocks.findIndex((b) => b.type !== "hero_slider");
  const split = firstOther === -1 ? page.blocks.length : firstOther;
  const banners = page.blocks.slice(0, split);
  const rest = page.blocks.slice(split);
  // A "split" hero with a heading becomes the page's main heading.
  const heroHasTitle = banners.some((b) => b.type === "hero_slider" && b.props.layout === "split" && b.props.heading);

  return (
    <CatalogLayout hero={banners.length > 0 ? <RenderBlocks blocks={banners} fullWidth /> : undefined}>
      <RenderBlocks blocks={rest} titleTaken={heroHasTitle} />
    </CatalogLayout>
  );
}

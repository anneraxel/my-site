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

  return (
    <CatalogLayout>
      <RenderBlocks blocks={page.blocks} />
    </CatalogLayout>
  );
}

import { notFound } from "next/navigation";
import { getPublishedPage } from "@/lib/data/pages";
import { getMenu } from "@/lib/data/menus";
import { Container } from "@/components/ui/container";
import { RenderBlocks } from "@/components/sections/render-blocks";
import { SidebarNav } from "@/components/site/sidebar-nav";

/**
 * Homepage: the "home" page's sections, with the catalogue sidebar on the
 * left on large screens (layout Rachelle chose, modelled on the reference).
 */
export default async function HomePage() {
  const [page, sidebar] = await Promise.all([getPublishedPage("home"), getMenu("sidebar")]);
  if (!page) notFound();

  return (
    <div className="bg-surface">
      <Container className="flex items-start gap-6 py-6 lg:py-8">
        {sidebar.length > 0 && (
          <aside className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] w-60 shrink-0 overflow-y-auto lg:block">
            <SidebarNav items={sidebar} />
          </aside>
        )}
        <div className="min-w-0 flex-1 space-y-6">
          <RenderBlocks blocks={page.blocks} />
        </div>
      </Container>
    </div>
  );
}

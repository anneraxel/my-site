import type { ReactNode } from "react";
import { getMenu } from "@/lib/data/menus";
import { Container } from "@/components/ui/container";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";
import { SidebarNav } from "./sidebar-nav";

/**
 * Grey catalogue page frame: optional breadcrumb strip, the "sidebar" menu
 * on the left (large screens) and the page content on the right.
 * Used by the homepage, category pages and collection pages.
 */
export async function CatalogLayout({
  breadcrumbs,
  top,
  children,
}: {
  breadcrumbs?: Crumb[];
  /** Full-width content above the sidebar and page content (e.g. the homepage banner). */
  top?: ReactNode;
  children: ReactNode;
}) {
  const sidebar = await getMenu("sidebar");

  return (
    <div className="bg-surface">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <Container className="py-6 lg:py-8">
        {top && <div className="mb-6">{top}</div>}
        <div className="flex items-start gap-6">
          {sidebar.length > 0 && (
            <aside className="hidden w-60 shrink-0 lg:block">
              <SidebarNav items={sidebar} />
            </aside>
          )}
          <div className="min-w-0 flex-1 space-y-6">{children}</div>
        </div>
      </Container>
    </div>
  );
}

/** Page title with an optional intro box (navy left edge). */
export function CatalogIntro({ title, intro }: { title: string; intro?: string | null }) {
  return (
    <section>
      <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">{title}</h1>
      {intro && (
        <p className="mt-4 rounded-r-[var(--radius-control)] border-l-4 border-primary bg-primary-soft px-5 py-4 text-sm leading-relaxed whitespace-pre-line text-foreground sm:text-base">
          {intro}
        </p>
      )}
    </section>
  );
}

/** Grey placeholder shown for a split second while a catalogue page loads. */
export function CatalogSkeleton() {
  return (
    <div className="bg-surface">
      <div className="h-11 border-b border-line bg-primary-soft" />
      <Container className="flex gap-6 py-8">
        <div className="hidden h-96 w-60 shrink-0 animate-pulse rounded-[var(--radius-card)] bg-background lg:block" />
        <div className="flex-1 space-y-6">
          <div className="h-9 w-2/3 animate-pulse rounded-lg bg-line" />
          <div className="h-20 animate-pulse rounded-[var(--radius-control)] bg-primary-soft" />
          <div className="h-80 animate-pulse rounded-[var(--radius-card)] bg-background" />
        </div>
      </Container>
    </div>
  );
}

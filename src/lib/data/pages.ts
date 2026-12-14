import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { PageRow } from "@/lib/types";
import { blockPropsSchemas, type ParsedBlock } from "@/lib/validation/blocks";
import { CACHE_TAGS } from "./cache-tags";
import { getPublicData } from "./source";

export interface PublishedPage {
  id: string;
  slug: string;
  title: string;
  seo_title: string | null;
  seo_description: string | null;
  og_image_id: string | null;
  /** Visible sections whose type is built and whose settings are valid. */
  blocks: ParsedBlock[];
}

function parseBlocks(page: PageRow): ParsedBlock[] {
  return page.content.blocks.flatMap((block) => {
    if (!block.visible) return [];
    const schema = blockPropsSchemas[block.type as keyof typeof blockPropsSchemas];
    if (!schema) {
      // Section type not built yet (see src/lib/validation/blocks.ts).
      return [];
    }
    const parsed = schema.safeParse(block.props);
    if (!parsed.success) {
      console.warn(`Page "${page.slug}": section ${block.id} (${block.type}) has invalid settings and was skipped.`);
      return [];
    }
    return [{ id: block.id, type: block.type, props: parsed.data } as ParsedBlock];
  });
}

/** A published page by slug ("home" for the homepage). Never reads drafts. */
export async function getPublishedPage(slug: string): Promise<PublishedPage | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.pages);

  const page = (await getPublicData()).pages.find((p) => p.slug === slug && p.status === "published");
  if (!page) return null;
  return {
    id: page.id,
    slug: page.slug,
    title: page.title,
    seo_title: page.seo_title,
    seo_description: page.seo_description,
    og_image_id: page.og_image_id,
    blocks: parseBlocks(page),
  };
}

/** Pages that have their own route and must not be served by /[slug]. */
export const PAGES_WITH_OWN_ROUTE = ["home", "products"] as const;

/** Slugs of published pages shown at /[slug] (pre-built at deploy time). */
export async function getPublishedPageSlugs(): Promise<string[]> {
  const reserved: readonly string[] = PAGES_WITH_OWN_ROUTE;
  return (await getPublicData()).pages.filter((p) => p.status === "published" && !reserved.includes(p.slug)).map((p) => p.slug);
}

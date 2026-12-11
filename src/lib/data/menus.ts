import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { MenuItemRow } from "@/lib/types";
import { sampleCategories, sampleMenuItems, sampleMenus, samplePages, sampleTags } from "./sample";
import { CACHE_TAGS } from "./cache-tags";

/** A menu item with its link already worked out, ready for the header/footer. */
export interface NavItem {
  id: string;
  label: string;
  description: string | null;
  href: string | null; // null = heading only (no link)
  newTab: boolean;
  children: NavItem[];
}

export function pageHref(slug: string) {
  return slug === "home" ? "/" : `/${slug}`;
}

/** Turns a menu item's link target into a URL. Hidden/unpublished targets give null. */
function resolveHref(item: MenuItemRow): string | null {
  switch (item.link_type) {
    case "url":
      return item.url;
    case "page": {
      const page = samplePages.find((p) => p.id === item.page_id && p.status === "published");
      return page ? pageHref(page.slug) : null;
    }
    case "category": {
      const cat = sampleCategories.find((c) => c.id === item.category_id && c.is_visible);
      return cat ? `/category/${cat.slug}` : null;
    }
    case "tag": {
      const tag = sampleTags.find((t) => t.id === item.tag_id && t.is_visible);
      return tag ? `/collections/${tag.slug}` : null;
    }
    case "product":
      // Phase 2 step 3 adds sample products; until then product links are skipped.
      return null;
    case "none":
      return null;
  }
}

/**
 * The visible items of a menu ("header" or "footer") as a tree.
 * Items whose target no longer exists are dropped, unless they have children.
 */
export async function getMenu(key: string): Promise<NavItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.menus, CACHE_TAGS.catalog, CACHE_TAGS.pages);

  const menu = sampleMenus.find((m) => m.key === key);
  if (!menu) return [];
  const rows = sampleMenuItems
    .filter((i) => i.menu_id === menu.id && i.is_visible)
    .sort((a, b) => a.position - b.position);

  const build = (parentId: string | null): NavItem[] =>
    rows
      .filter((r) => r.parent_id === parentId)
      .flatMap((r) => {
        const href = resolveHref(r);
        const children = build(r.id);
        const brokenLink = r.link_type !== "none" && href === null;
        if (brokenLink && children.length === 0) return [];
        return [
          {
            id: r.id,
            label: r.label,
            description: r.description,
            href,
            newTab: r.open_in_new_tab,
            children,
          },
        ];
      });

  return build(null);
}

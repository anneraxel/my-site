import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { MenuItemRow } from "@/lib/types";
import { sampleCategories, sampleMedia, sampleMenuItems, sampleMenus, samplePages, sampleTags } from "./sample";
import { CACHE_TAGS } from "./cache-tags";
import { toImageData, type ImageData } from "./media";

/** A menu item with its link already worked out, ready for the header/footer. */
export interface NavItem {
  id: string;
  label: string;
  description: string | null;
  href: string | null; // null = heading only (no link)
  newTab: boolean;
  icon: string | null;
  image: ImageData | null;
  /** Name of the linked category/collection, shown above picture cards. */
  eyebrow: string | null;
  children: NavItem[];
}

export function pageHref(slug: string) {
  return slug === "home" ? "/" : `/${slug}`;
}

/** Turns a menu item's link target into a URL (and the target's name). Hidden targets give null. */
function resolveTarget(item: MenuItemRow): { href: string | null; name: string | null } {
  switch (item.link_type) {
    case "url":
      return { href: item.url, name: null };
    case "page": {
      const page = samplePages.find((p) => p.id === item.page_id && p.status === "published");
      return { href: page ? pageHref(page.slug) : null, name: page?.title ?? null };
    }
    case "category": {
      const cat = sampleCategories.find((c) => c.id === item.category_id && c.is_visible);
      return { href: cat ? `/category/${cat.slug}` : null, name: cat?.name ?? null };
    }
    case "tag": {
      const tag = sampleTags.find((t) => t.id === item.tag_id && t.is_visible);
      return { href: tag ? `/collections/${tag.slug}` : null, name: tag?.name ?? null };
    }
    case "product":
      // Sample products arrive in a later step; until then product links are skipped.
      return { href: null, name: null };
    case "none":
      return { href: null, name: null };
  }
}

/**
 * The visible items of a menu ("header" or "footer") as a tree.
 * Items whose target no longer exists are dropped, unless they have children.
 */
export async function getMenu(key: string): Promise<NavItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.menus, CACHE_TAGS.catalog, CACHE_TAGS.pages, CACHE_TAGS.media);

  const menu = sampleMenus.find((m) => m.key === key);
  if (!menu) return [];
  const rows = sampleMenuItems
    .filter((i) => i.menu_id === menu.id && i.is_visible)
    .sort((a, b) => a.position - b.position);

  const build = (parentId: string | null): NavItem[] =>
    rows
      .filter((r) => r.parent_id === parentId)
      .flatMap((r) => {
        const { href, name } = resolveTarget(r);
        const children = build(r.id);
        const brokenLink = r.link_type !== "none" && href === null;
        if (brokenLink && children.length === 0) return [];
        const media = r.image_id ? sampleMedia.find((m) => m.id === r.image_id) : undefined;
        const isCollectionLink = r.link_type === "category" || r.link_type === "tag";
        return [
          {
            id: r.id,
            label: r.label,
            description: r.description,
            href,
            newTab: r.open_in_new_tab,
            icon: r.icon,
            image: media ? toImageData(media) : null,
            eyebrow: isCollectionLink && name && name !== r.label ? name : null,
            children,
          },
        ];
      });

  return build(null);
}

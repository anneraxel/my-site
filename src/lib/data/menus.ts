import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { MenuItemRow } from "@/lib/types";
import { CACHE_TAGS } from "./cache-tags";
import { getPublicData, type PublicData } from "./source";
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
function resolveTarget(d: PublicData, item: MenuItemRow): { href: string | null; name: string | null } {
  switch (item.link_type) {
    case "url":
      return { href: item.url, name: null };
    case "page": {
      const page = d.pages.find((p) => p.id === item.page_id && p.status === "published");
      return { href: page ? pageHref(page.slug) : null, name: page?.title ?? null };
    }
    case "category": {
      const cat = d.categories.find((c) => c.id === item.category_id && c.is_visible);
      return { href: cat ? `/category/${cat.slug}` : null, name: cat?.name ?? null };
    }
    case "tag": {
      const tag = d.tags.find((t) => t.id === item.tag_id && t.is_visible);
      return { href: tag ? `/collections/${tag.slug}` : null, name: tag?.name ?? null };
    }
    case "product": {
      const product = d.products.find((p) => p.id === item.product_id && p.status === "published");
      return { href: product ? `/products/${product.slug}` : null, name: product?.name ?? null };
    }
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
  cacheTag(CACHE_TAGS.menus, CACHE_TAGS.catalog, CACHE_TAGS.pages, CACHE_TAGS.media, CACHE_TAGS.products);
  const d = await getPublicData();

  const menu = d.menus.find((m) => m.key === key);
  if (!menu) return [];
  const rows = d.menuItems
    .filter((i) => i.menu_id === menu.id && i.is_visible)
    .sort((a, b) => a.position - b.position);

  const build = (parentId: string | null): NavItem[] =>
    rows
      .filter((r) => r.parent_id === parentId)
      .flatMap((r) => {
        const { href, name } = resolveTarget(d, r);
        const children = build(r.id);
        const brokenLink = r.link_type !== "none" && href === null;
        if (brokenLink && children.length === 0) return [];
        const media = r.image_id ? d.media.find((m) => m.id === r.image_id) : undefined;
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

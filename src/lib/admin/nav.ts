import type { AppRole } from "@/lib/auth";
import type { AdminIconName } from "@/components/admin/admin-icons";

/**
 * Admin sidebar. `minRole` follows the roles table in PROJECT_PLAN.md §5;
 * links a person may not use are hidden, and the pages themselves check
 * the role again on the server.
 * `built: false` = the screen comes in a later Phase 3 step.
 */
export interface AdminNavItem {
  href: string;
  label: string;
  icon: AdminIconName;
  minRole: AppRole;
  built: boolean;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: "",
    items: [{ href: "/admin", label: "Dashboard", icon: "home", minRole: "editor", built: true }],
  },
  {
    label: "Catalogue",
    items: [
      { href: "/admin/products", label: "Products", icon: "box", minRole: "editor", built: false },
      { href: "/admin/categories", label: "Categories", icon: "folder", minRole: "editor", built: false },
      { href: "/admin/collections", label: "Collections", icon: "tag", minRole: "editor", built: false },
      { href: "/admin/media", label: "Media library", icon: "image", minRole: "editor", built: false },
    ],
  },
  {
    label: "Website",
    items: [
      { href: "/admin/homepage", label: "Homepage", icon: "layout", minRole: "editor", built: false },
      { href: "/admin/pages", label: "Pages", icon: "file", minRole: "editor", built: false },
      { href: "/admin/navigation", label: "Menus & footer", icon: "menu", minRole: "admin", built: false },
      { href: "/admin/settings", label: "Site settings", icon: "settings", minRole: "admin", built: false },
      { href: "/admin/redirects", label: "Redirects", icon: "link", minRole: "editor", built: false },
    ],
  },
  {
    label: "Customers",
    items: [{ href: "/admin/enquiries", label: "Enquiries", icon: "inbox", minRole: "admin", built: false }],
  },
  {
    label: "Team",
    items: [
      { href: "/admin/users", label: "Users & roles", icon: "users", minRole: "owner", built: false },
      { href: "/admin/activity", label: "Activity log", icon: "history", minRole: "admin", built: false },
    ],
  },
];

export const ADMIN_NAV_ITEMS = ADMIN_NAV.flatMap((g) => g.items);

export function adminNavItemFor(path: string): AdminNavItem | undefined {
  return ADMIN_NAV_ITEMS.find((i) => i.href === path);
}

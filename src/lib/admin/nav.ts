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
  /** Shown beside the section name in the sidebar. */
  icon?: AdminIconName;
  items: AdminNavItem[];
}

export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: "",
    items: [{ href: "/admin", label: "Dashboard", icon: "home", minRole: "editor", built: true }],
  },
  {
    label: "Catalogue",
    icon: "box",
    items: [
      { href: "/admin/products", label: "Products", icon: "box", minRole: "editor", built: true },
      { href: "/admin/categories", label: "Categories", icon: "folder", minRole: "editor", built: true },
      { href: "/admin/collections", label: "Collections", icon: "tag", minRole: "editor", built: true },
      { href: "/admin/media", label: "Media library", icon: "image", minRole: "editor", built: true },
    ],
  },
  {
    label: "Website",
    icon: "layout",
    items: [
      { href: "/admin/homepage", label: "Homepage", icon: "layout", minRole: "editor", built: true },
      { href: "/admin/pages", label: "Pages", icon: "file", minRole: "editor", built: true },
      { href: "/admin/navigation", label: "Menus & footer", icon: "menu", minRole: "admin", built: true },
      { href: "/admin/settings", label: "Site settings", icon: "settings", minRole: "admin", built: true },
      { href: "/admin/redirects", label: "Redirects", icon: "link", minRole: "editor", built: true },
    ],
  },
  {
    label: "Customers",
    icon: "inbox",
    items: [{ href: "/admin/enquiries", label: "Enquiries", icon: "inbox", minRole: "admin", built: true }],
  },
  {
    label: "Team",
    icon: "users",
    items: [
      { href: "/admin/users", label: "Users & roles", icon: "users", minRole: "owner", built: true },
      { href: "/admin/activity", label: "Activity log", icon: "history", minRole: "admin", built: true },
    ],
  },
];

/** Coloured shortcut buttons at the top of the sidebar (hidden from roles that may not use them). */
export interface AdminShortcut {
  href: string;
  label: string;
  icon: AdminIconName;
  minRole: AppRole;
  /** Background colour of the button. */
  color: string;
}

export const ADMIN_SHORTCUTS: AdminShortcut[] = [
  { href: "/admin/products/new", label: "Add a product", icon: "box", minRole: "editor", color: "bg-emerald-500 hover:bg-emerald-600" },
  { href: "/admin/enquiries", label: "Enquiries", icon: "inbox", minRole: "admin", color: "bg-amber-400 hover:bg-amber-500" },
  { href: "/admin/media", label: "Media library", icon: "image", minRole: "editor", color: "bg-sky-500 hover:bg-sky-600" },
  { href: "/admin/pages", label: "Pages", icon: "file", minRole: "editor", color: "bg-orange-500 hover:bg-orange-600" },
  { href: "/admin/settings", label: "Site settings", icon: "settings", minRole: "admin", color: "bg-red-500 hover:bg-red-600" },
];

export const ADMIN_NAV_ITEMS = ADMIN_NAV.flatMap((g) => g.items);

export function adminNavItemFor(path: string): AdminNavItem | undefined {
  return ADMIN_NAV_ITEMS.find((i) => i.href === path);
}

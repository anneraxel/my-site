import { z } from "zod";

/** Admin roles. Safe to use in the browser too (no secrets, no session). */

export const APP_ROLES = ["editor", "admin", "owner"] as const;
export type AppRole = (typeof APP_ROLES)[number];
export const appRoleSchema = z.enum(APP_ROLES);

/** editor < admin < owner, as in the database (public.has_role). */
const RANK: Record<AppRole, number> = { editor: 1, admin: 2, owner: 3 };

export const ROLE_LABELS: Record<AppRole, string> = { editor: "Editor", admin: "Admin", owner: "Owner" };

/** What each role may do (PROJECT_PLAN.md section 5), shown on the Users screen. */
export const ROLE_DESCRIPTIONS: Record<AppRole, string> = {
  editor: "Products, categories, collections, pictures, pages, homepage and redirects.",
  admin: "Everything an editor can do, plus menus, site settings, enquiries, deleting and the activity log.",
  owner: "Everything, plus inviting people and changing their roles.",
};

export function roleAtLeast(role: AppRole, min: AppRole): boolean {
  return RANK[role] >= RANK[min];
}

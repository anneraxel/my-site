import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

/**
 * Who is signed in to the admin, and what they may do.
 *
 * PHASE 3 PLACEHOLDER: there is no real login yet. On Rachelle's computer
 * (`npm run dev`) she can "sign in" as a sample Owner, Admin or Editor to try
 * the admin screens; the choice is kept in a cookie. On the public website
 * the admin is switched off entirely (see ADMIN_PREVIEW_ENABLED).
 * PHASE 4: replace getSession() with Supabase Auth + the profiles table.
 * Callers do not change.
 */

export const APP_ROLES = ["editor", "admin", "owner"] as const;
export type AppRole = (typeof APP_ROLES)[number];
export const appRoleSchema = z.enum(APP_ROLES);

/** editor < admin < owner, as in the database (public.has_role). */
const RANK: Record<AppRole, number> = { editor: 1, admin: 2, owner: 3 };

export const ROLE_LABELS: Record<AppRole, string> = { editor: "Editor", admin: "Admin", owner: "Owner" };

export interface Session {
  userId: string;
  email: string;
  name: string;
  role: AppRole;
}

/**
 * The admin only works while developing locally until Phase 4 adds real
 * sign-in. On Vercel (a production build) every /admin page is "not found".
 */
export const ADMIN_PREVIEW_ENABLED = process.env.NODE_ENV === "development";

export const PREVIEW_ROLE_COOKIE = "vmom_admin_preview_role";

/** PLACEHOLDER sample accounts for the local preview. */
const PREVIEW_USERS: Record<AppRole, Omit<Session, "role">> = {
  owner: { userId: "preview-owner", email: "owner@example.com", name: "Sample Owner" },
  admin: { userId: "preview-admin", email: "admin@example.com", name: "Sample Admin" },
  editor: { userId: "preview-editor", email: "editor@example.com", name: "Sample Editor" },
};

export function roleAtLeast(role: AppRole, min: AppRole): boolean {
  return RANK[role] >= RANK[min];
}

/** The signed-in staff member, or null. */
export async function getSession(): Promise<Session | null> {
  if (!ADMIN_PREVIEW_ENABLED) return null;
  const value = (await cookies()).get(PREVIEW_ROLE_COOKIE)?.value;
  const role = appRoleSchema.safeParse(value);
  if (!role.success) return null;
  return { ...PREVIEW_USERS[role.data], role: role.data };
}

/**
 * Use at the top of every admin page and every admin server action.
 * Not signed in → login page. Signed in without enough rights → dashboard
 * with a "no access" message.
 */
export async function requireRole(min: AppRole): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (!roleAtLeast(session.role, min)) redirect("/admin?denied=1");
  return session;
}

export function previewUserFor(role: AppRole): Session {
  return { ...PREVIEW_USERS[role], role };
}

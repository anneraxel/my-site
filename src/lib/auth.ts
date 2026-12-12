import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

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

import { appRoleSchema, roleAtLeast, type AppRole } from "./auth-roles";

export { APP_ROLES, appRoleSchema, ROLE_LABELS, roleAtLeast, type AppRole } from "./auth-roles";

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

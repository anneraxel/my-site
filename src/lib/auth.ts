import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerDb } from "@/lib/supabase/server";
import { appRoleSchema, roleAtLeast, type AppRole } from "./auth-roles";

/**
 * Who is signed in to the admin, and what they may do.
 *
 * Sign-in is Supabase Auth (email + password). The role and the on/off
 * switch come from public.profiles, which only an owner can change.
 */

export { APP_ROLES, appRoleSchema, ROLE_LABELS, roleAtLeast, type AppRole } from "./auth-roles";

export interface Session {
  userId: string;
  email: string;
  name: string;
  role: AppRole;
}

/** The profile behind a verified login, or null if there is none or it is switched off. */
export async function sessionFor(db: SupabaseClient): Promise<Session | null> {
  const { data } = await db.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const { data: profile } = await db
    .from("profiles")
    .select("id, email, full_name, role, is_active")
    .eq("id", userId)
    .maybeSingle();
  if (!profile || !profile.is_active) return null;
  const role = appRoleSchema.safeParse(profile.role);
  if (!role.success) return null;

  return {
    userId,
    email: profile.email,
    name: profile.full_name || profile.email,
    role: role.data,
  };
}

/** The signed-in, active staff member, or null. Looked up once per request. */
export const getSession = cache(async (): Promise<Session | null> => sessionFor(await createServerDb()));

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

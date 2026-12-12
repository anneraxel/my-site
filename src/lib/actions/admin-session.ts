"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_PREVIEW_ENABLED, appRoleSchema, PREVIEW_ROLE_COOKIE } from "@/lib/auth";

/**
 * PHASE 3 PLACEHOLDER sign-in for trying the admin on Rachelle's computer.
 * Refuses to work on the public website. Phase 4 replaces this with
 * Supabase email + password sign-in.
 */
export async function previewSignIn(formData: FormData): Promise<void> {
  if (!ADMIN_PREVIEW_ENABLED) redirect("/");
  const role = appRoleSchema.safeParse(formData.get("role"));
  if (!role.success) redirect("/admin/login?error=role");
  (await cookies()).set(PREVIEW_ROLE_COOKIE, role.data, {
    httpOnly: true,
    sameSite: "lax",
    path: "/admin",
    maxAge: 60 * 60 * 8, // 8 hours
  });
  redirect("/admin");
}

export async function signOut(): Promise<void> {
  (await cookies()).delete({ name: PREVIEW_ROLE_COOKIE, path: "/admin" });
  redirect("/admin/login?signed_out=1");
}

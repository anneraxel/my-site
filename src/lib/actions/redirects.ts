"use server";

import { requireRole } from "@/lib/auth";
import { getAdminRedirects } from "@/lib/data/admin";
import { idSchema } from "@/lib/validation/catalog";
import { redirectFormSchema } from "@/lib/validation/redirect";
import { failed, invalid, notConnected, type ActionResult } from "./result";

/**
 * Redirect writes (editor and up). Role checked and input validated on the server.
 * NOT CONNECTED (Phase 3): nothing is stored yet. Phase 4 writes to the
 * redirects table and the public site starts following them.
 */

export async function addRedirect(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const parsed = redirectFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const from = parsed.data.from_path.replace(/\/$/, "") || "/";
  const existing = (await getAdminRedirects()).find((r) => r.fromPath === from);
  if (existing) {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: { from_path: `This address already goes to ${existing.toPath}. Delete that redirect first.` } };
  }
  return notConnected("Redirect not added");
}

export async function deleteRedirect(id: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return failed("That redirect could not be found.");
  if (!(await getAdminRedirects()).some((r) => r.id === parsed.data)) return failed("That redirect could not be found.");
  return notConnected("Redirect not deleted");
}

"use server";

import { requireRole } from "@/lib/auth";
import { siteSettingsFormSchema } from "@/lib/validation/settings";
import { invalid, notConnected, type ActionResult } from "./result";

/**
 * Site settings (admin and up). Role checked and input validated on the server.
 * NOT CONNECTED (Phase 3): nothing is stored yet. Phase 4 writes the draft to
 * site_settings_drafts; Publish copies it to site_settings and refreshes the whole website.
 */

export async function saveSettingsDraft(input: unknown): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = siteSettingsFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return notConnected("Draft not saved");
}

export async function publishSettings(input: unknown): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = siteSettingsFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return notConnected("Not published");
}

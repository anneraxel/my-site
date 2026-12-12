"use server";

import { requireRole } from "@/lib/auth";
import { menuFormSchema } from "@/lib/validation/menu";
import { invalid, notConnected, type ActionResult } from "./result";

/**
 * Menu writes (admin and up). Role checked and input validated on the server.
 * NOT CONNECTED (Phase 3): nothing is stored yet. Phase 4 replaces the menu's
 * items in one transaction (menus save immediately, no drafts) and refreshes the website.
 */
export async function saveMenu(input: unknown): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = menuFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return notConnected("Menu not saved");
}

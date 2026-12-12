"use server";

import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getAdminPageMeta, getTakenPageSlugs } from "@/lib/data/admin";
import { sanitizeSectionProps } from "@/lib/sanitize";
import { idSchema } from "@/lib/validation/catalog";
import { pageFormSchema, RESERVED_PAGE_SLUGS } from "@/lib/validation/page";
import { failed, invalid, notConnected, type ActionResult } from "./result";

/**
 * Page and homepage writes (editor and up). Role checked and input validated
 * on the server first; formatted text is cleaned before it would be stored.
 * NOT CONNECTED (Phase 3): nothing is stored yet. Phase 4 writes the draft
 * to page_drafts, and Publish copies it to pages and refreshes the website.
 */

const saveInput = z.object({ id: idSchema.nullable(), values: pageFormSchema });

async function check(input: unknown): Promise<ActionResult | { values: z.output<typeof pageFormSchema> }> {
  const parsed = saveInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { id, values } = parsed.data;

  const existing = id ? await getAdminPageMeta(id) : null;
  if (id && !existing) return failed("That page could not be found.");
  if (existing?.isSystem && existing.slug !== values.slug) {
    return failed(`The web address of "${existing.title}" is fixed, because other parts of the website rely on it.`);
  }
  if (!existing?.isSystem) {
    const reserved: readonly string[] = RESERVED_PAGE_SLUGS;
    if (reserved.includes(values.slug)) {
      return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: { slug: "This web address is used by another part of the website" } };
    }
    const taken = (await getTakenPageSlugs()).some((t) => t.slug === values.slug && t.id !== id);
    if (taken) return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: { slug: "Another page already uses this web address" } };
  }

  // Clean formatted text (rich text, step texts, FAQ answers) before it is stored.
  const blocks = values.blocks.map((b) => ({ ...b, props: sanitizeSectionProps(b.type, b.props) }));
  return { values: { ...values, blocks } };
}

export async function savePageDraft(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const checked = await check(input);
  if ("ok" in checked) return checked;
  return notConnected("Draft not saved");
}

export async function publishPage(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const checked = await check(input);
  if ("ok" in checked) return checked;
  return notConnected("Not published");
}

export async function deletePage(id: unknown): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return failed("That page could not be found.");
  const page = await getAdminPageMeta(parsed.data);
  if (!page) return failed("That page could not be found.");
  if (page.isSystem) return failed(`"${page.title}" is a built-in page and cannot be deleted. You can hide its sections instead.`);
  return notConnected("Not deleted");
}

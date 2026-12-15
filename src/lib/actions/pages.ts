"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { requireRole } from "@/lib/auth";
import { getAdminPageMeta } from "@/lib/data/admin";
import { CACHE_TAGS } from "@/lib/data/cache-tags";
import { sanitizeSectionProps } from "@/lib/sanitize";
import { createServerDb } from "@/lib/supabase/server";
import { idSchema } from "@/lib/validation/catalog";
import { pageFormSchema, RESERVED_PAGE_SLUGS } from "@/lib/validation/page";
import { failed, invalid, type ActionResult } from "./result";

/**
 * Page and homepage writes (editor and up). Every action checks the role on
 * the server, validates the input with Zod, cleans formatted text, and then
 * writes AS the signed-in person, so the database checks the role again
 * (Row Level Security).
 *
 *   Save draft → stores the form in page_drafts. Visitors keep seeing the
 *                published version. A new page is created hidden ("draft").
 *   Publish    → stores the form, then publish_page() copies it to the live
 *                page in one step (and forwards the old address if the web
 *                address changed).
 *   Delete     → removes a page the owner added (admins and owners only;
 *                built-in pages such as the homepage cannot be deleted).
 */

const saveInput = z.object({ id: idSchema.nullable(), values: pageFormSchema });
type PageValues = z.output<typeof pageFormSchema>;

async function check(input: unknown): Promise<ActionResult | { id: string | null; isSystem: boolean; values: PageValues }> {
  const parsed = saveInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { id, values } = parsed.data;

  const existing = id ? await getAdminPageMeta(id) : null;
  if (id && !existing) return failed("That page could not be found. Please reload the page.");
  if (existing?.isSystem && existing.slug !== values.slug) {
    return failed(`The web address of "${existing.title}" is fixed, because other parts of the website rely on it.`);
  }
  if (!existing?.isSystem) {
    const reserved: readonly string[] = RESERVED_PAGE_SLUGS;
    if (reserved.includes(values.slug)) {
      return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: { slug: "This web address is used by another part of the website" } };
    }
  }

  // Clean formatted text (rich text, step texts, FAQ answers) before it is stored.
  const blocks = values.blocks.map((b) => ({ ...b, props: sanitizeSectionProps(b.type, b.props) }));
  return { id, isSystem: existing?.isSystem ?? false, values: { ...values, blocks } };
}

/** A friendly message for a database error. */
function problem(error: PostgrestError | null, what: string): ActionResult {
  if (error?.code === "23505") {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: { slug: "Another page already uses this web address" } };
  }
  if (error?.code === "23503") return failed("A picture, category, collection or product you chose no longer exists. Please reload the page and try again.");
  if (error?.code === "42501") return failed("Your account isn't allowed to do this.");
  if (error?.code === "23514") return failed("Something in the page isn't allowed (for example a web address the website itself uses). Please check the details and try again.");
  return failed(`${what} didn't work. Please try again. (${error?.message ?? "unknown error"})`);
}

async function slugUsedByOther(db: SupabaseClient, slug: string, id: string | null): Promise<boolean> {
  let query = db.from("pages").select("id").eq("slug", slug).limit(1);
  if (id) query = query.neq("id", id);
  const { data } = await query;
  return (data ?? []).length > 0;
}

async function log(db: SupabaseClient, action: string, id: string, label: string) {
  // The activity log is a record, not essential: a failure here never blocks the save.
  await db.from("activity_log").insert({ action, entity_type: "page", entity_id: id, details: { label } });
}

/** Stores the form as the page's draft. Creates the page (hidden) first if it is new. */
async function storeDraft(
  db: SupabaseClient,
  id: string | null,
  isSystem: boolean,
  values: PageValues,
): Promise<{ ok: true; id: string; created: boolean } | { ok: false; result: ActionResult }> {
  if (!isSystem && (await slugUsedByOther(db, values.slug, id))) {
    return { ok: false, result: problem({ code: "23505" } as PostgrestError, "Saving") };
  }
  let pageId = id;
  let created = false;
  if (!pageId) {
    const { data, error } = await db
      .from("pages")
      .insert({
        title: values.title,
        slug: values.slug,
        status: "draft",
        content: { blocks: values.blocks },
        seo_title: values.seo_title || null,
        seo_description: values.seo_description || null,
        og_image_id: values.og_image_id,
      })
      .select("id")
      .single();
    if (error || !data) return { ok: false, result: problem(error, "Saving") };
    pageId = data.id as string;
    created = true;
  }
  const { error } = await db
    .from("page_drafts")
    .upsert({ page_id: pageId, data: values, updated_at: new Date().toISOString() }, { onConflict: "page_id" });
  if (error) return { ok: false, result: problem(error, "Saving") };
  return { ok: true, id: pageId, created };
}

export async function savePageDraft(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const checked = await check(input);
  if ("ok" in checked) return checked;

  const db = await createServerDb();
  const stored = await storeDraft(db, checked.id, checked.isSystem, checked.values);
  if (!stored.ok) return stored.result;
  await log(db, stored.created ? "create" : "update", stored.id, checked.values.title);
  return {
    ok: true,
    id: stored.id,
    message: stored.created
      ? "Draft saved. Visitors can't see this page until you press Publish."
      : "Draft saved. Visitors still see the published version until you press Publish.",
  };
}

export async function publishPage(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const checked = await check(input);
  if ("ok" in checked) return checked;

  const db = await createServerDb();
  const stored = await storeDraft(db, checked.id, checked.isSystem, checked.values);
  if (!stored.ok) return stored.result;

  const { error } = await db.rpc("publish_page", { p_page_id: stored.id });
  if (error) {
    const r = problem(error, "Publishing");
    // A new page exists from now on (hidden), so the editor keeps its id.
    return stored.created ? { ...r, id: stored.id, message: `${r.message} Your changes were saved as a draft.` } : r;
  }
  updateTag(CACHE_TAGS.pages);
  updateTag(CACHE_TAGS.menus); // menu links show page titles and addresses
  updateTag(CACHE_TAGS.redirects); // the old address is forwarded if it changed
  return { ok: true, id: stored.id, message: "Published. Your changes are on the website now." };
}

export async function deletePage(id: unknown): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return failed("That page could not be found.");
  const page = await getAdminPageMeta(parsed.data);
  if (!page) return failed("That page could not be found. It may already be deleted.");
  if (page.isSystem) return failed(`"${page.title}" is a built-in page and cannot be deleted. You can hide its sections instead.`);

  const db = await createServerDb();
  const { data, error } = await db.from("pages").delete().eq("id", parsed.data).select("id");
  if (error) return problem(error, "Deleting");
  if (!data || data.length === 0) return failed("Your account isn't allowed to delete pages.");
  await db.from("activity_log").insert({ action: "delete", entity_type: "page", entity_id: null, details: { label: page.title } });
  updateTag(CACHE_TAGS.pages);
  updateTag(CACHE_TAGS.menus);
  return { ok: true, message: `"${page.title}" was deleted.` };
}

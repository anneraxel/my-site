"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { requireRole } from "@/lib/auth";
import { categorySiblingIds, categoryUsage, collectionIds } from "@/lib/data/admin";
import { CACHE_TAGS } from "@/lib/data/cache-tags";
import { createServerDb } from "@/lib/supabase/server";
import { categoryFormSchema, collectionFormSchema, idSchema, orderSchema, visibilitySchema } from "@/lib/validation/catalog";
import { failed, invalid, type ActionResult } from "./result";

/**
 * Category and collection writes. Every action checks the role on the server,
 * validates the input with Zod, then writes AS the signed-in person, so the
 * database checks the role again (Row Level Security). Categories and
 * collections have no drafts: a save shows on the website straight away.
 * Collections are stored in the "tags" table.
 */

type Kind = "category" | "collection";
const TABLE: Record<Kind, "categories" | "tags"> = { category: "categories", collection: "tags" };
const PUBLIC_PATH: Record<Kind, string> = { category: "/category/", collection: "/collections/" };

const saveInput = z.object({ id: idSchema.nullable(), values: z.unknown() });

/** Categories and collections appear in menus and on product pages, so refresh those too. */
function refreshWebsite() {
  updateTag(CACHE_TAGS.catalog);
  updateTag(CACHE_TAGS.menus);
  updateTag(CACHE_TAGS.products);
  updateTag(CACHE_TAGS.redirects);
}

function problem(error: PostgrestError | null, kind: Kind, what: string): ActionResult {
  if (error?.code === "23505") {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: { slug: `Another ${kind} already uses this web address` } };
  }
  if (error?.code === "23503") {
    return kind === "category"
      ? failed("This category is still used (by products, subcategories or a menu link). Move those first.")
      : failed("A picture or link you chose no longer exists. Please reload the page and try again.");
  }
  if (error?.code === "42501") return failed("Your account isn't allowed to do this.");
  // Messages raised on purpose by the database (e.g. "only two levels of categories").
  if ((error?.code === "22023" || error?.code === "P0001") && error.message) return failed(error.message);
  if (error?.code === "23514") return failed("One of the fields is too long or not allowed. Please check the form and try again.");
  return failed(`${what} didn't work. Please try again. (${error?.message ?? "unknown error"})`);
}

async function log(db: SupabaseClient, action: string, kind: Kind, id: string | null, label: string) {
  // The activity log is a record, not essential: a failure here never blocks the save.
  await db.from("activity_log").insert({ action, entity_type: kind, entity_id: id, details: { label } });
}

/** Next free position at the end of a list (new items go to the bottom). */
async function nextPosition(db: SupabaseClient, kind: Kind, parentId: string | null): Promise<number> {
  let query = db.from(TABLE[kind]).select("position").order("position", { ascending: false }).limit(1);
  if (kind === "category") query = parentId ? query.eq("parent_id", parentId) : query.is("parent_id", null);
  const { data } = await query;
  return ((data?.[0]?.position as number | undefined) ?? -1) + 1;
}

/** After a web address changes, send the old address to the new one (like products and pages do). */
async function rememberOldAddress(db: SupabaseClient, kind: Kind, oldSlug: string, newSlug: string) {
  if (oldSlug === newSlug) return;
  const from = PUBLIC_PATH[kind] + oldSlug;
  const to = PUBLIC_PATH[kind] + newSlug;
  await db.from("redirects").delete().in("from_path", [from, to]);
  await db.from("redirects").insert({ from_path: from, to_path: to, status_code: 301 });
}

/** Shared save for both kinds. `columns` are the table's columns from the form. */
async function save(kind: Kind, id: string | null, columns: Record<string, unknown> & { slug: string; name: string }): Promise<ActionResult> {
  const db = await createServerDb();

  const { data: clash } = await (id
    ? db.from(TABLE[kind]).select("id").eq("slug", columns.slug).neq("id", id).limit(1)
    : db.from(TABLE[kind]).select("id").eq("slug", columns.slug).limit(1));
  if ((clash ?? []).length > 0) return problem({ code: "23505" } as PostgrestError, kind, "Saving");

  if (!id) {
    const position = await nextPosition(db, kind, (columns.parent_id as string | null | undefined) ?? null);
    const { data, error } = await db.from(TABLE[kind]).insert({ ...columns, position }).select("id").single();
    if (error || !data) return problem(error, kind, "Saving");
    await log(db, "create", kind, data.id as string, columns.name);
    refreshWebsite();
    return { ok: true, id: data.id as string, message: `Saved. The ${kind} is on the website${columns.is_visible ? "" : " but hidden"}.` };
  }

  const { data: before, error: readError } = await db.from(TABLE[kind]).select("slug, parent_id").eq("id", id).maybeSingle();
  if (readError) return problem(readError, kind, "Saving");
  if (!before) return failed(`That ${kind} could not be found. It may have been deleted.`);

  const update: Record<string, unknown> = { ...columns, updated_at: new Date().toISOString() };
  // A category moved under another parent goes to the end of its new list.
  if (kind === "category" && (before.parent_id ?? null) !== ((columns.parent_id as string | null) ?? null)) {
    update.position = await nextPosition(db, kind, (columns.parent_id as string | null) ?? null);
  }
  const { data, error } = await db.from(TABLE[kind]).update(update).eq("id", id).select("id");
  if (error) return problem(error, kind, "Saving");
  if (!data || data.length === 0) return failed("Your account isn't allowed to change this.");

  await rememberOldAddress(db, kind, before.slug as string, columns.slug);
  await log(db, "update", kind, id, columns.name);
  refreshWebsite();
  return { ok: true, id, message: "Saved. The website shows the changes now." };
}

async function setVisible(kind: Kind, input: unknown): Promise<ActionResult> {
  const parsed = visibilitySchema.safeParse(input);
  if (!parsed.success) return failed(`That ${kind} could not be found.`);
  const db = await createServerDb();
  const { data, error } = await db
    .from(TABLE[kind])
    .update({ is_visible: parsed.data.is_visible, updated_at: new Date().toISOString() })
    .eq("id", parsed.data.id)
    .select("id, name");
  if (error) return problem(error, kind, "Switching");
  if (!data || data.length === 0) return failed(`That ${kind} could not be found. Please reload the page.`);
  await log(db, parsed.data.is_visible ? "show" : "hide", kind, parsed.data.id, data[0].name as string);
  refreshWebsite();
  return { ok: true, message: parsed.data.is_visible ? `"${data[0].name}" is shown on the website.` : `"${data[0].name}" is hidden from the website.` };
}

async function saveOrder(kind: Kind, ids: string[]): Promise<ActionResult> {
  const db = await createServerDb();
  const results = await Promise.all(ids.map((id, position) => db.from(TABLE[kind]).update({ position }).eq("id", id).select("id")));
  const bad = results.find((r) => r.error || !r.data || r.data.length === 0);
  if (bad) return bad.error ? problem(bad.error, kind, "Saving the order") : failed("Your account isn't allowed to change the order.");
  await log(db, "reorder", kind, null, kind === "category" ? "Categories" : "Collections");
  refreshWebsite();
  return { ok: true, message: "New order saved. The website shows it now." };
}

async function remove(kind: Kind, id: string): Promise<ActionResult> {
  const db = await createServerDb();
  const { data, error } = await db.from(TABLE[kind]).delete().eq("id", id).select("id, name");
  if (error) return problem(error, kind, "Deleting");
  if (!data || data.length === 0) return failed(`That ${kind} could not be found. It may already be deleted.`);
  await log(db, "delete", kind, null, data[0].name as string);
  refreshWebsite();
  return { ok: true, message: `"${data[0].name}" was deleted.` };
}

/* ---------------- categories ---------------- */

export async function saveCategory(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const outer = saveInput.safeParse(input);
  if (!outer.success) return failed("Something went wrong. Please reload the page.");
  const parsed = categoryFormSchema.safeParse(outer.data.values);
  if (!parsed.success) return invalid(parsed.error);
  const { id } = outer.data;
  const v = parsed.data;
  if (id && v.parent_id === id) return failed("A category cannot be inside itself.");
  if (id && v.parent_id && (await categoryUsage(id)).children > 0) {
    return failed("This category has its own subcategories, so it cannot become a subcategory (only two levels are allowed).");
  }
  return save("category", id, {
    name: v.name,
    slug: v.slug,
    description: v.description,
    parent_id: v.parent_id,
    image_id: v.image_id,
    is_visible: v.is_visible,
    seo_title: v.seo_title || null,
    seo_description: v.seo_description || null,
  });
}

export async function deleteCategory(id: unknown): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return failed("That category could not be found.");
  const usage = await categoryUsage(parsed.data);
  if (usage.children > 0) return failed(`This category still has ${usage.children} subcategories. Move or delete them first.`);
  if (usage.products > 0) return failed(`This category still contains ${usage.products} products. Move them to another category first.`);
  return remove("category", parsed.data);
}

export async function saveCategoryOrder(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) return failed("The new order could not be read. Please reload the page and try again.");
  const { parent_id, ids } = parsed.data;
  if (!sameSet(ids, await categorySiblingIds(parent_id))) {
    return failed("The list changed while you were sorting. Please reload the page and try again.");
  }
  return saveOrder("category", ids);
}

export async function setCategoryVisible(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  return setVisible("category", input);
}

/* ---------------- collections ---------------- */

export async function saveCollection(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const outer = saveInput.safeParse(input);
  if (!outer.success) return failed("Something went wrong. Please reload the page.");
  const parsed = collectionFormSchema.safeParse(outer.data.values);
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  return save("collection", outer.data.id, {
    name: v.name,
    slug: v.slug,
    description: v.description,
    layout: v.layout,
    is_visible: v.is_visible,
    seo_title: v.seo_title || null,
    seo_description: v.seo_description || null,
  });
}

export async function deleteCollection(id: unknown): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return failed("That collection could not be found.");
  // Products simply leave the collection (the products themselves stay).
  return remove("collection", parsed.data);
}

export async function saveCollectionOrder(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) return failed("The new order could not be read. Please reload the page and try again.");
  if (!sameSet(parsed.data.ids, await collectionIds())) {
    return failed("The list changed while you were sorting. Please reload the page and try again.");
  }
  return saveOrder("collection", parsed.data.ids);
}

export async function setCollectionVisible(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  return setVisible("collection", input);
}

function sameSet(a: string[], b: string[]): boolean {
  return a.length === b.length && new Set(a).size === a.length && b.every((id) => a.includes(id));
}

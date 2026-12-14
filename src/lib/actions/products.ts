"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import { requireRole } from "@/lib/auth";
import { getAdminProduct } from "@/lib/data/admin";
import { CACHE_TAGS } from "@/lib/data/cache-tags";
import { sanitizeRichText } from "@/lib/sanitize";
import { createServerDb } from "@/lib/supabase/server";
import { productFormSchema, productIdSchema, type ProductFormValues } from "@/lib/validation/product";

/**
 * Product writes from the admin. Every action checks the role on the server,
 * validates the input with Zod, and then writes AS the signed-in person, so
 * the database checks the role again (Row Level Security).
 *
 *   save      → stores the form, then publish_product() copies it to the live
 *               product; the On/Off choice decides whether visitors see it
 *               (a new product first gets a hidden "draft" product row)
 *   on/off    → setProductLive(), the switch in the products list
 *   duplicate → a new draft product with a unique "-copy" web address
 *   delete    → removes the product (admins and owners only)
 */

export type ProductActionResult =
  | { ok: true; message: string; id?: string }
  | {
      ok: false;
      message: string;
      notConnected?: boolean;
      fieldErrors?: Record<string, string>;
      /** Set when a new product was created even though a later step failed. */
      id?: string;
    };

/** Turns Zod issues into { "price_options.0.name": "message" } for the form. */
function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    out[key] ??= issue.message;
  }
  return out;
}

function clean(values: ProductFormValues): ProductFormValues {
  return { ...values, description: sanitizeRichText(values.description) };
}

const saveInput = z.object({ id: productIdSchema.nullable(), values: z.unknown() });

async function checkProduct(input: unknown): Promise<
  { ok: true; id: string | null; values: ProductFormValues } | { ok: false; result: ProductActionResult }
> {
  const outer = saveInput.safeParse(input);
  if (!outer.success) return { ok: false, result: { ok: false, message: "Something went wrong. Please reload the page." } };
  const parsed = productFormSchema.safeParse(outer.data.values);
  if (!parsed.success) {
    return {
      ok: false,
      result: { ok: false, message: "Please fix the highlighted fields.", fieldErrors: fieldErrorsFrom(parsed.error) },
    };
  }
  return { ok: true, id: outer.data.id, values: clean(parsed.data) };
}

/** A friendly message for a database error. */
function problem(error: PostgrestError | null, what: string): ProductActionResult {
  if (error?.code === "23505") {
    return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: { slug: "Another product already uses this web address" } };
  }
  if (error?.code === "23503") {
    return { ok: false, message: "A category, collection or picture you chose no longer exists. Please reload the page and try again." };
  }
  if (error?.code === "42501") return { ok: false, message: "Your account isn't allowed to do this." };
  // Messages raised on purpose by the database (e.g. "Choose a main category before publishing").
  if (error?.code === "22023" && error.message) return { ok: false, message: error.message };
  return { ok: false, message: `${what} didn't work. Please try again. (${error?.message ?? "unknown error"})` };
}

/** The live product columns, for a brand-new product's first (hidden) row. */
function productColumns(v: ProductFormValues) {
  return {
    name: v.name,
    slug: v.slug,
    code: v.code || null,
    short_description: v.short_description,
    description: v.description,
    price_from: v.price_from,
    price_suffix: v.price_suffix || "/pc",
    min_order_qty: v.min_order_qty,
    lead_time: v.lead_time || null,
    badge: v.badge || null,
    is_featured: v.is_featured,
    seo_title: v.seo_title || null,
    seo_description: v.seo_description || null,
  };
}

async function slugUsedByOther(db: SupabaseClient, slug: string, id: string | null): Promise<boolean> {
  let query = db.from("products").select("id").eq("slug", slug).limit(1);
  if (id) query = query.neq("id", id);
  const { data } = await query;
  return (data ?? []).length > 0;
}

async function log(db: SupabaseClient, action: string, id: string, label: string) {
  // The activity log is a record, not essential: a failure here never blocks the save.
  await db.from("activity_log").insert({ action, entity_type: "product", entity_id: id, details: { label } });
}

/** Stores the form as the product's draft. Creates the product first if it is new. */
async function storeDraft(
  db: SupabaseClient,
  id: string | null,
  values: ProductFormValues,
): Promise<{ ok: true; id: string; created: boolean } | { ok: false; result: ProductActionResult }> {
  if (await slugUsedByOther(db, values.slug, id)) {
    return { ok: false, result: problem({ code: "23505" } as PostgrestError, "Saving") };
  }
  let productId = id;
  let created = false;
  if (!productId) {
    const { data, error } = await db
      .from("products")
      .insert({ ...productColumns(values), status: "draft" })
      .select("id")
      .single();
    if (error || !data) return { ok: false, result: problem(error, "Saving") };
    productId = data.id as string;
    created = true;
  }
  const { error } = await db
    .from("product_drafts")
    .upsert({ product_id: productId, data: values, updated_at: new Date().toISOString() }, { onConflict: "product_id" });
  if (error) return { ok: false, result: problem(error, "Saving") };
  return { ok: true, id: productId, created };
}

const saveInputWithLive = z.object({ id: productIdSchema.nullable(), values: z.unknown(), live: z.boolean() });

/**
 * Save (the buttons Save / Save & Back / Save & Continue): the changes go
 * straight to the product, and the On/Off choice decides whether visitors see
 * it. Internally the form is stored as a draft and publish_product() copies it
 * to the live product in one all-or-nothing step; a product that is Off is then
 * set back to hidden.
 */
export async function saveProduct(input: unknown): Promise<ProductActionResult> {
  await requireRole("editor");
  const outer = saveInputWithLive.safeParse(input);
  if (!outer.success) return { ok: false, message: "Something went wrong. Please reload the page." };
  const checked = await checkProduct({ id: outer.data.id, values: outer.data.values });
  if (!checked.ok) return checked.result;
  const { live } = outer.data;

  const db = await createServerDb();
  const stored = await storeDraft(db, checked.id, checked.values);
  if (!stored.ok) return stored.result;

  const { error } = await db.rpc("publish_product", { p_product_id: stored.id });
  if (error) {
    const result = problem(error, "Saving");
    return stored.created && !result.ok ? { ...result, id: stored.id, message: `${result.message} The product was created but is not on the website yet.` } : result;
  }
  if (!live) {
    const { error: hideError } = await db.from("products").update({ status: "draft" }).eq("id", stored.id);
    if (hideError) return problem(hideError, "Switching off");
  }
  await log(db, stored.created ? "create" : "update", stored.id, checked.values.name);
  updateTag(CACHE_TAGS.products);
  updateTag(CACHE_TAGS.redirects);
  return {
    ok: true,
    id: stored.id,
    message: live ? "Saved. The website shows these details now." : "Saved. The product is switched off, so visitors don't see it.",
  };
}

/** "Polo Shirt" → a copy with a web address no other product uses. */
export async function duplicateProduct(id: unknown): Promise<ProductActionResult> {
  await requireRole("editor");
  const parsed = productIdSchema.safeParse(id);
  if (!parsed.success) return { ok: false, message: "That product could not be found." };
  const original = await getAdminProduct(parsed.data);
  if (!original) return { ok: false, message: "That product could not be found." };

  const db = await createServerDb();
  const base = `${original.values.slug}`.slice(0, 100);
  let slug = `${base}-copy`;
  for (let n = 2; await slugUsedByOther(db, slug, null); n++) slug = `${base}-copy-${n}`;
  const values: ProductFormValues = { ...original.values, name: `${original.values.name} (copy)`.slice(0, 200), slug };

  const stored = await storeDraft(db, null, values);
  if (!stored.ok) return stored.result;
  await log(db, "create", stored.id, values.name);
  return { ok: true, id: stored.id, message: "Copied. The copy is switched Off, so visitors don't see it yet: change what you need, switch it On and click Save." };
}

const liveInput = z.object({ id: productIdSchema, live: z.boolean() });

/**
 * The On/Off switch in the products list.
 *   Off → hidden from the website (status "draft"); saved changes are kept.
 *   On  → shown again. A product that was never published is published
 *         (its saved draft becomes the live version), like clicking Publish.
 */
export async function setProductLive(input: unknown): Promise<ProductActionResult> {
  await requireRole("editor");
  const parsed = liveInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: "That product could not be found." };
  const { id, live } = parsed.data;

  const db = await createServerDb();
  const { data: row, error: readError } = await db.from("products").select("name, published_at").eq("id", id).maybeSingle();
  if (readError) return problem(readError, live ? "Switching on" : "Switching off");
  if (!row) return { ok: false, message: "That product could not be found. Please reload the page." };

  if (live && !row.published_at) {
    const { error } = await db.rpc("publish_product", { p_product_id: id });
    if (error) return problem(error, "Switching on");
  } else {
    const { data, error } = await db
      .from("products")
      .update({ status: live ? "published" : "draft", updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id");
    if (error) return problem(error, live ? "Switching on" : "Switching off");
    if (!data || data.length === 0) return { ok: false, message: "Your account isn't allowed to change this." };
    await log(db, live ? "show" : "hide", id, row.name as string);
  }
  updateTag(CACHE_TAGS.products);
  return { ok: true, message: live ? `"${row.name}" is on the website.` : `"${row.name}" is hidden from the website.` };
}

const sortInput = z.object({
  id: productIdSchema,
  sortOrder: z.number().int("Use a whole number").min(0, "Use 0 or more").max(9999, "Use 9999 or less"),
});

/**
 * The Sort number in the products list. Lower numbers come first on the website
 * (after Featured products, when visitors sort by "Featured").
 */
export async function setProductSortOrder(input: unknown): Promise<ProductActionResult> {
  await requireRole("editor");
  const parsed = sortInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please enter a number." };
  const { id, sortOrder } = parsed.data;

  const db = await createServerDb();
  const { data, error } = await db
    .from("products")
    .update({ sort_order: sortOrder, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id, name");
  if (error) return problem(error, "Saving the sort number");
  if (!data || data.length === 0) return { ok: false, message: "Your account isn't allowed to change this." };
  await log(db, "update", id, data[0].name as string);
  updateTag(CACHE_TAGS.products);
  return { ok: true, message: "Saved" };
}

export async function deleteProduct(id: unknown): Promise<ProductActionResult> {
  await requireRole("admin");
  const parsed = productIdSchema.safeParse(id);
  if (!parsed.success) return { ok: false, message: "That product could not be found." };

  const db = await createServerDb();
  // Pictures stay in the media library; menu links to this product are removed with it.
  const { data, error } = await db.from("products").delete().eq("id", parsed.data).select("id, name");
  if (error) return problem(error, "Deleting");
  if (!data || data.length === 0) return { ok: false, message: "That product could not be found. It may already be deleted." };
  await db.from("activity_log").insert({ action: "delete", entity_type: "product", entity_id: null, details: { label: data[0].name } });
  updateTag(CACHE_TAGS.products);
  updateTag(CACHE_TAGS.menus);
  return { ok: true, message: `"${data[0].name}" was deleted.` };
}

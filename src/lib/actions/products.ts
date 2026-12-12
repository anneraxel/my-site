"use server";

import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { sanitizeRichText } from "@/lib/sanitize";
import { productFormSchema, productIdSchema, type ProductFormValues } from "@/lib/validation/product";

/**
 * Product writes from the admin. Every action checks the role on the server
 * and validates the input with Zod before anything else.
 *
 * NOT CONNECTED (Phase 3): after the checks pass, nothing is stored yet and
 * the action answers `notConnected: true`. Phase 4 writes to Supabase:
 *   save    → upsert product_drafts (product row created as "draft" if new)
 *   publish → save, then rpc("publish_product", { p_product_id })
 *   duplicate → copy into a new draft with slug "<slug>-copy"
 *   delete  → delete from products (admins and owners only)
 * and calls revalidateTag/revalidatePath so the public site updates.
 */

export type ProductActionResult =
  | { ok: true; message: string; id?: string }
  | {
      ok: false;
      message: string;
      notConnected?: boolean;
      fieldErrors?: Record<string, string>;
    };

const NOT_CONNECTED = "Not saved yet: the database is connected in Phase 4. Everything you entered is valid.";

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

/** Save as draft: visitors keep seeing the published version. */
export async function saveProductDraft(input: unknown): Promise<ProductActionResult> {
  await requireRole("editor");
  const checked = await checkProduct(input);
  if (!checked.ok) return checked.result;
  // Phase 4: upsert into product_drafts.
  return { ok: false, notConnected: true, message: NOT_CONNECTED };
}

/** Publish: the website shows these details. */
export async function publishProduct(input: unknown): Promise<ProductActionResult> {
  await requireRole("editor");
  const checked = await checkProduct(input);
  if (!checked.ok) return checked.result;
  // Phase 4: save draft, then rpc("publish_product"), then revalidate.
  return { ok: false, notConnected: true, message: NOT_CONNECTED };
}

export async function duplicateProduct(id: unknown): Promise<ProductActionResult> {
  await requireRole("editor");
  if (!productIdSchema.safeParse(id).success) return { ok: false, message: "That product could not be found." };
  // Phase 4: copy into a new draft with a unique "-copy" web address.
  return { ok: false, notConnected: true, message: "Not duplicated yet: the database is connected in Phase 4." };
}

export async function deleteProduct(id: unknown): Promise<ProductActionResult> {
  await requireRole("admin");
  if (!productIdSchema.safeParse(id).success) return { ok: false, message: "That product could not be found." };
  // Phase 4: delete from products (pictures stay in the media library), then revalidate.
  return { ok: false, notConnected: true, message: "Not deleted: the database is connected in Phase 4." };
}

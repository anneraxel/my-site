import { z } from "zod";
import { priceTierSchema } from "@/lib/pricing";

/**
 * The product form (admin). Same shape as the product draft JSON in
 * supabase/migrations/0001_initial_schema.sql, and the same limits as the
 * database columns. Used by the form in the browser AND re-checked by the
 * server action (never trust the browser).
 */

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** "Polo Shirt 11" → "polo-shirt-11" */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
    .replace(/-+$/g, "");
}

const trimmed = (max: number, label: string) =>
  z.string().trim().max(max, `${label} can be at most ${max} characters`);

/** Empty text box → null; otherwise a number in range. */
const optionalNumber = (schema: z.ZodNumber) =>
  z.preprocess((v) => (v === "" || v === null || v === undefined ? null : Number(v)), schema.nullable());

export const productFormSchema = z
  .object({
    name: trimmed(200, "Name").min(1, "Please enter a product name"),
    slug: trimmed(120, "Web address")
      .min(1, "Please enter a web address")
      .regex(SLUG_PATTERN, "Use only small letters, numbers and single dashes, e.g. polo-shirt-11"),
    code: trimmed(60, "Product code"),
    short_description: trimmed(500, "Short description"),
    description: z.string().max(50000, "The description is too long"), // sanitised on the server
    price_from: optionalNumber(z.number({ error: "Enter a price like 12.50" }).min(0, "The price cannot be negative").max(100000)),
    price_suffix: trimmed(20, "Price unit"),
    min_order_qty: optionalNumber(z.number({ error: "Enter a whole number" }).int("Enter a whole number").min(1, "At least 1")),
    lead_time: trimmed(120, "Lead time"),
    badge: trimmed(40, "Badge"),
    is_featured: z.boolean(),
    seo_title: trimmed(120, "Google title"),
    seo_description: trimmed(320, "Google description"),
    categories: z
      .array(z.object({ category_id: z.uuid(), is_primary: z.boolean() }))
      .min(1, "Choose at least one category")
      .max(20),
    tag_ids: z.array(z.uuid()).max(20),
    images: z
      .array(z.object({ media_id: z.uuid(), alt_text: trimmed(300, "Picture description") }))
      .max(20, "At most 20 pictures"),
    specs: z
      .array(
        z.object({
          label: trimmed(80, "Detail name").min(1, "Each detail needs a name"),
          value: trimmed(500, "Detail value").min(1, "Each detail needs a value"),
        }),
      )
      .max(30, "At most 30 details"),
    price_options: z
      .array(
        z.object({
          name: trimmed(80, "Option name").min(1, "Each logo option needs a name"),
          method: trimmed(80, "Print method"),
          tiers: z.array(priceTierSchema).max(50),
        }),
      )
      .max(10, "At most 10 logo options"),
  })
  .refine((p) => p.categories.filter((c) => c.is_primary).length === 1, {
    message: "Choose one main category",
    path: ["categories"],
  });

export type ProductFormValues = z.infer<typeof productFormSchema>;
export type ProductFormInput = z.input<typeof productFormSchema>;

export const productIdSchema = z.uuid();

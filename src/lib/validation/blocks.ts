import { z } from "zod";

/**
 * Props for each page section ("block") type, validated with Zod.
 * The same schemas will validate the section editor in the admin (Phase 3).
 *
 * Built so far: rich_text, category_grid, product_row.
 * Not built yet (sections of these types are skipped on the site and
 * listed as unfinished): hero_slider, features, process_steps, logo_strip,
 * testimonials, faq, image_text, cta_banner, contact_form, enquiry_form.
 */

const text = (max: number) => z.string().trim().max(max);

export const richTextProps = z.object({
  heading: text(160).default(""),
  html: text(20000).default(""), // sanitised before saving and before rendering
  style: z.enum(["plain", "callout"]).default("plain"),
});

export const categoryGridProps = z.object({
  heading: text(160).default(""),
  category_ids: z.array(z.uuid()).max(40).default([]),
  style: z.enum(["circles", "tiles"]).default("circles"),
  show_counts: z.boolean().default(true),
});

export const productRowProps = z
  .object({
    heading: text(160).default(""),
    source: z.enum(["tag", "category", "manual"]),
    tag_id: z.uuid().nullable().default(null),
    category_id: z.uuid().nullable().default(null),
    product_ids: z.array(z.uuid()).max(24).default([]),
    sort: z.enum(["featured", "newest", "price_asc", "price_desc", "name"]).default("featured"),
    limit: z.number().int().min(1).max(24).default(10),
    show_count: z.boolean().default(true),
    see_more_label: text(40).default("See more"),
  })
  .refine((p) => p.source !== "tag" || p.tag_id, "Choose a collection")
  .refine((p) => p.source !== "category" || p.category_id, "Choose a category");

export const blockPropsSchemas = {
  rich_text: richTextProps,
  category_grid: categoryGridProps,
  product_row: productRowProps,
} as const;

export type BuiltBlockType = keyof typeof blockPropsSchemas;

export type ParsedBlock =
  | { id: string; type: "rich_text"; props: z.infer<typeof richTextProps> }
  | { id: string; type: "category_grid"; props: z.infer<typeof categoryGridProps> }
  | { id: string; type: "product_row"; props: z.infer<typeof productRowProps> };

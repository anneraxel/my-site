import { z } from "zod";
import { SLUG_PATTERN } from "./product";

/** Admin forms for categories, collections and the media library. Same limits as the database. */

const text = (max: number, label: string) => z.string().trim().max(max, `${label} can be at most ${max} characters`);
const slug = text(120, "Web address")
  .min(1, "Please enter a web address")
  .regex(SLUG_PATTERN, "Use only small letters, numbers and single dashes, e.g. gift-boxes");

const seo = {
  seo_title: text(120, "Google title"),
  seo_description: text(320, "Google description"),
};

export const categoryFormSchema = z.object({
  name: text(120, "Name").min(1, "Please enter a name"),
  slug,
  description: text(5000, "Description"),
  parent_id: z.uuid().nullable(),
  image_id: z.uuid().nullable(),
  is_visible: z.boolean(),
  ...seo,
});
export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export const collectionFormSchema = z.object({
  name: text(120, "Name").min(1, "Please enter a name"),
  slug,
  description: text(5000, "Description"),
  layout: z.enum(["grid", "ranked"]),
  is_visible: z.boolean(),
  ...seo,
});
export type CollectionFormValues = z.infer<typeof collectionFormSchema>;

export const idSchema = z.uuid();
/** New order of one list: main categories (parent_id null), the subcategories of one category, or all collections. */
export const orderSchema = z.object({ parent_id: z.uuid().nullable().default(null), ids: z.array(z.uuid()).min(1).max(500) });
export const visibilitySchema = z.object({ id: z.uuid(), is_visible: z.boolean() });

/* ---- media library ---- */

export const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml", "image/avif"] as const;
export const MEDIA_MAX_BYTES = 10 * 1024 * 1024; // 10 MB, as in the database and storage bucket

export const FOLDER_PATTERN = /^[a-z0-9-]{1,40}$/;

export const mediaDetailsSchema = z.object({
  alt_text: text(300, "Description"),
  folder: z.string().trim().regex(FOLDER_PATTERN, "Use small letters, numbers and dashes, e.g. products"),
});
export type MediaDetailsValues = z.infer<typeof mediaDetailsSchema>;

/** Checks an uploaded file before it is stored. */
export function checkUploadFile(file: unknown): string | null {
  if (!(file instanceof File) || file.size === 0) return "Please choose a picture.";
  if (!(MEDIA_TYPES as readonly string[]).includes(file.type)) return `"${file.name}" is not a supported picture (use JPG, PNG, WebP, GIF, SVG or AVIF).`;
  if (file.size > MEDIA_MAX_BYTES) return `"${file.name}" is larger than 10 MB. Please make it smaller first.`;
  return null;
}

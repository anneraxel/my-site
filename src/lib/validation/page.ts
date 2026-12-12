import { z } from "zod";
import { blockPropsSchemas, type BuiltBlockType } from "./blocks";
import { SLUG_PATTERN } from "./product";

/**
 * The page / homepage editor form. Each section's settings are checked with
 * the same schema the public site uses (src/lib/validation/blocks.ts).
 */

export const SECTION_TYPES = Object.keys(blockPropsSchemas) as BuiltBlockType[];
export const MAX_SECTIONS = 40;

const trimmed = (max: number, label: string) => z.string().trim().max(max, `${label} is too long`);

export const sectionSchema = z
  .object({
    id: z.string().trim().min(1).max(60).regex(/^[a-zA-Z0-9_-]+$/),
    type: z.enum(SECTION_TYPES as [BuiltBlockType, ...BuiltBlockType[]], { message: "Unknown section type" }),
    visible: z.boolean(),
    props: z.record(z.string(), z.unknown()),
  })
  .transform((block, ctx) => {
    const parsed = blockPropsSchemas[block.type].safeParse(block.props);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        ctx.addIssue({ code: "custom", message: issue.message, path: ["props", ...issue.path.map((p) => p as string | number)] });
      }
      return z.NEVER;
    }
    return { ...block, props: parsed.data as Record<string, unknown> };
  });

export const pageFormSchema = z.object({
  title: z.string().trim().min(1, "Please enter a page title").max(120, "Page title is too long"),
  slug: z
    .string()
    .trim()
    .min(1, "Please enter a web address")
    .max(80, "Web address is too long")
    .regex(SLUG_PATTERN, "Use only small letters, numbers and single dashes, e.g. about-us"),
  seo_title: trimmed(120, "Google title"),
  seo_description: trimmed(320, "Google description"),
  og_image_id: z.uuid().nullable(),
  blocks: z.array(sectionSchema).max(MAX_SECTIONS, `A page can have up to ${MAX_SECTIONS} sections`),
});

export type PageFormValues = z.input<typeof pageFormSchema>;
export type SectionValue = PageFormValues["blocks"][number];

/** Web addresses the site already uses for something else. */
export const RESERVED_PAGE_SLUGS = ["admin", "api", "category", "collections", "enquiry", "search", "products"] as const;

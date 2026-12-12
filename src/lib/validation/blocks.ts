import { z } from "zod";

/**
 * Props for each page section ("block") type, validated with Zod.
 * The same schemas will validate the section editor in the admin (Phase 3).
 *
 * Built: hero_slider, rich_text, category_grid, product_row, category_rows,
 * testimonials, process_steps, cta_banner, contact_form, features, faq,
 * image_text, enquiry_form. logo_strip was dropped (sections of that type are skipped).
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

/** A link editors may type: a page on this site (/...), a full https link or an email link. */
const linkHref = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => (v.startsWith("/") && !v.startsWith("//")) || /^https:\/\/\S+$/.test(v) || /^mailto:\S+@\S+$/.test(v),
    "Use a page path like /contact, a full https:// link or a mailto: link",
  );

/**
 * Banner at the top of a page.
 * layout "banner": full pictures (one = still banner, more = rotating slider).
 * layout "split": heading, text, button and badges on the left; rotating
 * pictures with captions on the right, on a full-width tinted band.
 * Slides rotate, pause on hover, and never move for visitors who turn off motion.
 */
export const heroSliderProps = z.object({
  layout: z.enum(["banner", "split"]).default("banner"),
  // ---- "split" layout only ----
  heading: text(120).default(""),
  /** Part of the heading to underline in the accent colour, e.g. "T-Shirt Printing". */
  heading_highlight: text(60).default(""),
  /** Short bold phrase that starts the description, e.g. "Good quality, fair prices". */
  lead: text(80).default(""),
  text: text(400).default(""),
  button_label: text(40).default(""),
  button_link: z.union([linkHref, z.literal("")]).default(""),
  /** Small line with a tick next to the button. */
  note: text(120).default(""),
  badges: z
    .array(z.object({ icon: text(40).default(""), label: text(40).min(1) }))
    .max(4)
    .default([]),
  rating: z
    .object({
      value: z.number().min(0).max(5).default(0), // 0 = hidden
      label: text(60).default(""), // e.g. "6 Google reviews"
      link: z.union([linkHref, z.literal("")]).default(""),
    })
    .default({ value: 0, label: "", link: "" }),
  slides: z
    .array(
      z.object({
        image_id: z.uuid({ message: "Choose a picture" }),
        /** Optional taller picture for phones. */
        mobile_image_id: z.uuid().nullable().default(null),
        /** Describe the picture, including any words written on it. */
        alt: text(200).default(""),
        /** banner: words shown on top of the picture (leave empty if the picture has its own text).
         *  split: caption title under the picture. */
        headline: text(120).default(""),
        /** banner: text on the picture. split: caption text. */
        text: text(300).default(""),
        button_label: text(40).default(""),
        link: z.union([linkHref, z.literal("")]).default(""),
      }),
    )
    .min(1)
    .max(8),
  autoplay_seconds: z.number().int().min(0).max(30).default(6), // 0 = no automatic rotation
});

/** One row of products for every category that has products ("All products" page). */
export const categoryRowsProps = z.object({
  level: z.enum(["main", "sub"]).default("sub"), // main categories, or their subcategories
  limit: z.number().int().min(1).max(24).default(5),
  show_count: z.boolean().default(true),
  see_more_label: text(40).default("See more"),
});

export const testimonialsProps = z.object({
  heading: text(160).default(""),
  /** Overall score box, e.g. Google rating. Hidden when review_count is 0. */
  summary: z
    .object({
      name: text(120).default(""),
      rating: z.number().min(0).max(5).default(0),
      review_count: z.number().int().min(0).max(1_000_000).default(0),
      source_label: text(40).default(""), // e.g. "Google"
      link: z.union([linkHref, z.literal("")]).default(""),
    })
    .default({ name: "", rating: 0, review_count: 0, source_label: "", link: "" }),
  items: z
    .array(
      z.object({
        name: text(80).min(1),
        rating: z.number().int().min(1).max(5),
        date_label: text(40).default(""),
        text: text(3000).default(""),
        reply: text(3000).default(""), // the business's reply, if any
        avatar_id: z.uuid().nullable().default(null),
      }),
    )
    .max(60)
    .default([]),
});

export const processStepsProps = z.object({
  heading: text(160).default(""),
  steps: z
    .array(z.object({ title: text(80).min(1), html: text(5000).default("") }))
    .min(1)
    .max(8),
});

export const ctaBannerProps = z.object({
  heading: text(120).min(1),
  text: text(400).default(""),
  buttons: z
    .array(z.object({ label: text(40).min(1), href: linkHref, style: z.enum(["solid", "outline"]).default("solid") }))
    .max(3)
    .default([]),
  /** Adds a WhatsApp button when a WhatsApp number is set in settings. */
  show_whatsapp: z.boolean().default(true),
});

/**
 * Contact details (from site settings) with a live Google map on the left,
 * and a "send us a message" form on the right.
 */
export const contactFormProps = z.object({
  details_heading: text(80).default("Contact Us"),
  form_heading: text(80).default("Send Us A Message"),
  form_intro: text(300).default(""),
  /** Small note under the address, e.g. "Visits by appointment only". Empty = hidden. */
  address_note: text(120).default(""),
  show_map: z.boolean().default(true),
});

/** "Why choose us" points: cards with an icon, a short title and a sentence. */
export const featuresProps = z.object({
  heading: text(160).default(""),
  intro: text(400).default(""),
  items: z
    .array(z.object({ icon: text(40).default(""), title: text(80).min(1), text: text(400).default("") }))
    .min(1)
    .max(12),
});

/** Questions that open and close to show the answer. Answers are sanitised rich text. */
export const faqProps = z.object({
  heading: text(160).default(""),
  items: z
    .array(z.object({ question: text(200).min(1), answer_html: text(5000).default("") }))
    .min(1)
    .max(40),
});

/** A picture next to formatted text, with an optional button. */
export const imageTextProps = z.object({
  heading: text(160).default(""),
  html: text(20000).default(""), // sanitised before saving and before rendering
  image_id: z.uuid({ message: "Choose a picture" }),
  /** Describe the picture. Empty = use the description saved in the media library. */
  alt: text(200).default(""),
  image_side: z.enum(["left", "right"]).default("left"),
  button_label: text(40).default(""),
  button_link: z.union([linkHref, z.literal("")]).default(""),
}).refine((p) => !p.button_label || p.button_link, { message: "Add a link for the button", path: ["button_link"] });

/** "Get a quote" form without products (saved as an enquiry). */
export const enquiryFormProps = z.object({
  heading: text(120).default("Get a Free Quote"),
  intro: text(400).default(""),
  submit_label: text(40).default("Send Enquiry"),
  ask_company: z.boolean().default(true),
  ask_quantity: z.boolean().default(true),
});

export const blockPropsSchemas = {
  hero_slider: heroSliderProps,
  rich_text: richTextProps,
  category_grid: categoryGridProps,
  product_row: productRowProps,
  category_rows: categoryRowsProps,
  testimonials: testimonialsProps,
  process_steps: processStepsProps,
  cta_banner: ctaBannerProps,
  contact_form: contactFormProps,
  features: featuresProps,
  faq: faqProps,
  image_text: imageTextProps,
  enquiry_form: enquiryFormProps,
} as const;

export type BuiltBlockType = keyof typeof blockPropsSchemas;

export type ParsedBlock =
  | { id: string; type: "hero_slider"; props: z.infer<typeof heroSliderProps> }
  | { id: string; type: "rich_text"; props: z.infer<typeof richTextProps> }
  | { id: string; type: "category_grid"; props: z.infer<typeof categoryGridProps> }
  | { id: string; type: "product_row"; props: z.infer<typeof productRowProps> }
  | { id: string; type: "category_rows"; props: z.infer<typeof categoryRowsProps> }
  | { id: string; type: "testimonials"; props: z.infer<typeof testimonialsProps> }
  | { id: string; type: "process_steps"; props: z.infer<typeof processStepsProps> }
  | { id: string; type: "cta_banner"; props: z.infer<typeof ctaBannerProps> }
  | { id: string; type: "contact_form"; props: z.infer<typeof contactFormProps> }
  | { id: string; type: "features"; props: z.infer<typeof featuresProps> }
  | { id: string; type: "faq"; props: z.infer<typeof faqProps> }
  | { id: string; type: "image_text"; props: z.infer<typeof imageTextProps> }
  | { id: string; type: "enquiry_form"; props: z.infer<typeof enquiryFormProps> };

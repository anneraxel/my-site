import { z } from "zod";
import { FONT_CHOICES } from "@/lib/brand/fonts";

/**
 * Shape of site_settings.data (see PROJECT_PLAN.md section 9).
 * Used to read settings safely on the public site and, in Phase 3, to
 * validate the admin settings form. Missing values fall back to defaults
 * so a half-filled settings row never breaks the site.
 */

const hexColor = z
  .string()
  .trim()
  .regex(/^#([0-9a-fA-F]{6})$/, "Use a 6-digit hex colour such as #00417B");

const optionalText = (max: number) => z.string().trim().max(max).catch("");

const fontChoice = z.enum(FONT_CHOICES);

const optionalUuid = z.uuid().nullable().catch(null);

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\/\S+$/.test(v), "Use a full link starting with https://")
  .catch("");

export const siteSettingsSchema = z.object({
  site_name: z.string().trim().min(1).max(80).catch("My Brand"),
  tagline: optionalText(160),
  logo_media_id: optionalUuid,
  favicon_media_id: optionalUuid,
  colors: z
    .object({
      primary: hexColor.catch("#00417B"),
      secondary: hexColor.catch("#FCD512"),
      accent: hexColor.catch("#FCD512"),
      background: hexColor.catch("#FFFFFF"),
      text: hexColor.catch("#000000"),
    })
    .catch({
      primary: "#00417B",
      secondary: "#FCD512",
      accent: "#FCD512",
      background: "#FFFFFF",
      text: "#000000",
    }),
  fonts: z
    .object({
      heading: fontChoice.catch("Arial"),
      body: fontChoice.catch("Arial"),
    })
    .catch({ heading: "Arial", body: "Arial" }),
  contact: z
    .object({
      email: optionalText(254),
      phone: optionalText(40),
      whatsapp: optionalText(40),
      address: optionalText(500),
      hours: optionalText(200),
      map_url: optionalUrl,
      /** Small note shown next to the address in the contact pop-up, e.g. "By appointment only". */
      address_note: optionalText(60).default(""),
    })
    .catch({ email: "", phone: "", whatsapp: "", address: "", hours: "", map_url: "", address_note: "" }),
  social: z
    .object({
      facebook: optionalUrl,
      instagram: optionalUrl,
      tiktok: optionalUrl,
      linkedin: optionalUrl,
      youtube: optionalUrl,
    })
    .catch({ facebook: "", instagram: "", tiktok: "", linkedin: "", youtube: "" }),
  seo: z
    .object({
      title_template: z
        .string()
        .trim()
        .max(120)
        .refine((v) => v.includes("%s"), "Must contain %s where the page title goes")
        .catch("%s | My Brand"),
      default_description: optionalText(320),
      og_image_media_id: optionalUuid,
    })
    .catch({ title_template: "%s | My Brand", default_description: "", og_image_media_id: null }),
  /** Short notes shown on every product page (under the pictures, and under the description). */
  product_page: z
    .object({
      image_note: optionalText(600),
      info_note: optionalText(600),
      /** Green box in the price quote, e.g. a delivery promise. */
      delivery_note: optionalText(300),
      /** Yellow box in the price quote explaining what the lead time excludes. */
      lead_time_note: optionalText(600),
    })
    .catch({ image_note: "", info_note: "", delivery_note: "", lead_time_note: "" }),
  /** Sales tax shown in price quotes. Off unless the business is tax-registered. */
  tax: z
    .object({
      enabled: z.boolean().catch(false),
      label: z.string().trim().min(1).max(20).catch("GST"),
      rate: z.number().min(0).max(50).catch(9), // percent
    })
    .catch({ enabled: false, label: "GST", rate: 9 }),
  currency: z
    .string()
    .trim()
    .regex(/^[A-Z]{3}$/)
    .catch("SGD"),
});

export type SiteSettings = z.infer<typeof siteSettingsSchema>;

/* ------------------------------------------------------------------ */
/* Admin form: the same shape, but strict (wrong values are reported  */
/* to the editor instead of silently replaced by defaults).           */
/* ------------------------------------------------------------------ */

const text = (max: number, label: string) => z.string().trim().max(max, `${label} is too long`);
const formHex = z.string().trim().regex(/^#([0-9a-fA-F]{6})$/, "Use a 6-digit colour code such as #00417B");
const formUrl = (label: string) =>
  text(500, label).refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "Use a full link starting with https://");
const phone = (label: string) =>
  text(40, label).refine((v) => v === "" || /^[\d\s+()-]+$/.test(v), "Use numbers only, e.g. +65 8189 2992");

export const siteSettingsFormSchema = z.object({
  site_name: z.string().trim().min(1, "Please enter the business name").max(80, "Business name is too long"),
  tagline: text(160, "Tagline"),
  logo_media_id: z.uuid().nullable(),
  favicon_media_id: z.uuid().nullable(),
  colors: z.object({ primary: formHex, secondary: formHex, accent: formHex, background: formHex, text: formHex }),
  fonts: z.object({ heading: z.enum(FONT_CHOICES), body: z.enum(FONT_CHOICES) }),
  contact: z.object({
    email: text(254, "Email").refine((v) => v === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), "Please enter a valid email address"),
    phone: phone("Phone"),
    whatsapp: phone("WhatsApp number"),
    address: text(500, "Address"),
    hours: text(200, "Opening hours"),
    map_url: formUrl("Map link"),
    address_note: text(60, "Address note"),
  }),
  social: z.object({
    facebook: formUrl("Facebook link"),
    instagram: formUrl("Instagram link"),
    tiktok: formUrl("TikTok link"),
    linkedin: formUrl("LinkedIn link"),
    youtube: formUrl("YouTube link"),
  }),
  seo: z.object({
    title_template: z
      .string()
      .trim()
      .max(120, "Title pattern is too long")
      .refine((v) => v.includes("%s"), "Must contain %s where the page title goes, e.g. %s | VMOM"),
    default_description: text(320, "Google description"),
    og_image_media_id: z.uuid().nullable(),
  }),
  product_page: z.object({
    image_note: text(600, "Note"),
    info_note: text(600, "Note"),
    delivery_note: text(300, "Delivery note"),
    lead_time_note: text(600, "Lead time note"),
  }),
  tax: z.object({
    enabled: z.boolean(),
    label: z.string().trim().min(1, "Please enter a name, e.g. GST").max(20, "Name is too long"),
    rate: z.number({ message: "Enter a number" }).min(0, "Cannot be below 0").max(50, "Cannot be above 50"),
  }),
  currency: z.string().trim().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code such as SGD"),
});

export type SiteSettingsFormValues = z.input<typeof siteSettingsFormSchema>;

import type { BuiltBlockType } from "@/lib/validation/blocks";

/**
 * What the section editor shows for each section type: a plain-English name,
 * a one-line explanation, the fields to fill in, and the settings a new
 * section starts with. The rules themselves live in src/lib/validation/blocks.ts
 * and are checked again on the server.
 */

export type Obj = Record<string, unknown>;
/** Show a field only when this returns true. `item` = the object the field is in, `section` = the whole section. */
type ShowIf = (item: Obj, section: Obj) => boolean;

interface Base {
  key: string;
  label: string;
  hint?: string;
  showIf?: ShowIf;
  /** Name of the tab this field is shown in (top-level fields only). See sectionTabs(). */
  tab?: string;
}

export type FieldDef =
  | (Base & { kind: "text"; max: number; rows?: number; placeholder?: string; required?: boolean })
  | (Base & { kind: "link" })
  | (Base & { kind: "richtext" })
  | (Base & { kind: "number"; min: number; max: number; step?: number })
  | (Base & { kind: "checkbox" })
  | (Base & { kind: "select"; options: { value: string; label: string }[] })
  | (Base & { kind: "image"; required?: boolean })
  | (Base & { kind: "icon" })
  | (Base & { kind: "category" })
  | (Base & { kind: "collection" })
  | (Base & { kind: "categories" })
  | (Base & { kind: "products" })
  | (Base & { kind: "group"; fields: FieldDef[] })
  | (Base & {
      kind: "list";
      itemLabel: string;
      /** Field whose value names each item in its header. */
      titleKey?: string;
      min?: number;
      max: number;
      fields: FieldDef[];
      newItem: () => Obj;
    });

export interface SectionTypeInfo {
  label: string;
  description: string;
  fields: FieldDef[];
  /** Settings for a newly added section. */
  create: () => Obj;
}

const LINK_HINT = "A page on this site like /contact, or a full link starting with https://";
const isSplit: ShowIf = (_i, s) => s.layout === "split";
const isBanner: ShowIf = (_i, s) => s.layout !== "split";

const heading = (label = "Heading"): FieldDef => ({ kind: "text", key: "heading", label, max: 160, hint: "Leave empty for no heading." });

export const SECTION_TYPE_INFO: Record<BuiltBlockType, SectionTypeInfo> = {
  hero_slider: {
    label: "Banner / picture slider",
    description: "Big pictures at the top of a page. More than one picture rotates automatically.",
    fields: [
      {
        kind: "select",
        key: "layout",
        label: "Layout",
        options: [
          { value: "banner", label: "Full-width pictures" },
          { value: "split", label: "Text on the left, rotating pictures on the right" },
        ],
      },
      { kind: "text", key: "heading", label: "Heading", max: 120, showIf: isSplit },
      { kind: "text", key: "heading_highlight", label: "Words to underline in the heading", max: 60, showIf: isSplit, hint: "Copy part of the heading exactly, e.g. T-Shirt Printing." },
      { kind: "text", key: "lead", label: "Bold opening phrase", max: 80, showIf: isSplit },
      { kind: "text", key: "text", label: "Text", max: 400, rows: 3, showIf: isSplit },
      { kind: "text", key: "button_label", label: "Button text", max: 40, showIf: isSplit },
      { kind: "link", key: "button_link", label: "Button link", showIf: isSplit, hint: LINK_HINT },
      { kind: "text", key: "note", label: "Small note next to the button", max: 120, showIf: isSplit },
      {
        kind: "list",
        key: "badges",
        label: "Badges",
        itemLabel: "Badge",
        titleKey: "label",
        max: 4,
        showIf: isSplit,
        newItem: () => ({ icon: "", label: "" }),
        fields: [
          { kind: "icon", key: "icon", label: "Icon" },
          { kind: "text", key: "label", label: "Text", max: 40, required: true },
        ],
      },
      {
        kind: "group",
        key: "rating",
        label: "Star rating",
        showIf: isSplit,
        hint: "Set the stars to 0 to hide the rating.",
        fields: [
          { kind: "number", key: "value", label: "Stars (0–5)", min: 0, max: 5, step: 0.1 },
          { kind: "text", key: "label", label: "Text", max: 60, placeholder: "e.g. 6 Google reviews" },
          { kind: "link", key: "link", label: "Link", hint: LINK_HINT },
        ],
      },
      {
        kind: "list",
        key: "slides",
        label: "Pictures",
        itemLabel: "Picture",
        titleKey: "headline",
        min: 1,
        max: 8,
        newItem: () => ({ image_id: "", mobile_image_id: null, alt: "", headline: "", text: "", button_label: "", link: "" }),
        fields: [
          { kind: "image", key: "image_id", label: "Picture", required: true },
          { kind: "image", key: "mobile_image_id", label: "Taller picture for phones (optional)", showIf: isBanner },
          { kind: "text", key: "alt", label: "Describe the picture", max: 200, hint: "For people who cannot see it. Include any words written on the picture." },
          { kind: "text", key: "headline", label: "Headline", max: 120, hint: "Banner: shown on the picture (leave empty if the picture has its own text). Split: caption title." },
          { kind: "text", key: "text", label: "Text", max: 300, rows: 2 },
          { kind: "text", key: "button_label", label: "Button text", max: 40, showIf: isBanner },
          { kind: "link", key: "link", label: "Link", hint: LINK_HINT },
        ],
      },
      { kind: "number", key: "autoplay_seconds", label: "Seconds per picture", min: 0, max: 30, tab: "Pictures", hint: "0 = do not rotate automatically." },
    ],
    create: () => ({
      layout: "banner",
      heading: "",
      heading_highlight: "",
      lead: "",
      text: "",
      button_label: "",
      button_link: "",
      note: "",
      badges: [],
      rating: { value: 0, label: "", link: "" },
      slides: [{ image_id: "", mobile_image_id: null, alt: "", headline: "", text: "", button_label: "", link: "" }],
      autoplay_seconds: 6,
    }),
  },

  rich_text: {
    label: "Text",
    description: "A heading with formatted text (bold, lists, links).",
    fields: [
      heading(),
      { kind: "richtext", key: "html", label: "Text" },
      {
        kind: "select",
        key: "style",
        label: "Style",
        options: [
          { value: "plain", label: "Plain" },
          { value: "callout", label: "Highlighted box" },
        ],
      },
    ],
    create: () => ({ heading: "", html: "", style: "plain" }),
  },

  image_text: {
    label: "Picture with text",
    description: "A picture beside a heading, text and an optional button.",
    fields: [
      { kind: "image", key: "image_id", label: "Picture", required: true },
      { kind: "text", key: "alt", label: "Describe the picture", max: 200, hint: "Leave empty to use the description from the media library." },
      {
        kind: "select",
        key: "image_side",
        label: "Picture position",
        options: [
          { value: "left", label: "Picture on the left" },
          { value: "right", label: "Picture on the right" },
        ],
      },
      heading(),
      { kind: "richtext", key: "html", label: "Text" },
      { kind: "text", key: "button_label", label: "Button text", max: 40, hint: "Leave empty for no button." },
      { kind: "link", key: "button_link", label: "Button link", hint: LINK_HINT },
    ],
    create: () => ({ heading: "", html: "", image_id: "", alt: "", image_side: "left", button_label: "", button_link: "" }),
  },

  category_grid: {
    label: "Category pictures",
    description: "Round pictures or tiles linking to the categories you pick.",
    fields: [
      heading(),
      { kind: "categories", key: "category_ids", label: "Categories", hint: "Ticked categories are shown in the order of the category list." },
      {
        kind: "select",
        key: "style",
        label: "Style",
        options: [
          { value: "circles", label: "Round pictures" },
          { value: "tiles", label: "Square tiles" },
        ],
      },
      { kind: "checkbox", key: "show_counts", label: "Show how many products each category has" },
    ],
    create: () => ({ heading: "", category_ids: [], style: "circles", show_counts: true }),
  },

  product_row: {
    label: "Row of products",
    description: "Products from a collection, a category, or ones you pick.",
    fields: [
      heading(),
      {
        kind: "select",
        key: "source",
        label: "Which products?",
        options: [
          { value: "tag", label: "From a collection" },
          { value: "category", label: "From a category" },
          { value: "manual", label: "Products I pick" },
        ],
      },
      { kind: "collection", key: "tag_id", label: "Collection", showIf: (i) => i.source === "tag" },
      { kind: "category", key: "category_id", label: "Category", showIf: (i) => i.source === "category" },
      { kind: "products", key: "product_ids", label: "Products", showIf: (i) => i.source === "manual" },
      {
        kind: "select",
        key: "sort",
        label: "Order",
        showIf: (i) => i.source !== "manual",
        options: [
          { value: "featured", label: "Sort number (as in the Products list)" },
          { value: "newest", label: "Newest first" },
          { value: "price_asc", label: "Price: low to high" },
          { value: "price_desc", label: "Price: high to low" },
          { value: "name", label: "Name A–Z" },
        ],
      },
      { kind: "number", key: "limit", label: "How many products (one line shows up to 5)", min: 1, max: 24 },
      { kind: "checkbox", key: "show_count", label: "Show the number of products" },
      { kind: "text", key: "see_more_label", label: '"See more" link text', max: 40 },
    ],
    create: () => ({
      heading: "",
      source: "tag",
      tag_id: null,
      category_id: null,
      product_ids: [],
      sort: "featured",
      limit: 10,
      show_count: true,
      see_more_label: "See more",
    }),
  },

  category_rows: {
    label: "Product rows for every category",
    description: "One row of products for each category that has products (the All Products page).",
    fields: [
      {
        kind: "select",
        key: "level",
        label: "Rows for",
        options: [
          { value: "main", label: "Main categories" },
          { value: "sub", label: "Subcategories" },
        ],
      },
      { kind: "number", key: "limit", label: "Products per row", min: 1, max: 24 },
      { kind: "checkbox", key: "show_count", label: "Show the number of products" },
      { kind: "text", key: "see_more_label", label: '"See more" link text', max: 40 },
    ],
    create: () => ({ level: "sub", limit: 5, show_count: true, see_more_label: "See more" }),
  },

  features: {
    label: "Feature cards (Why choose us)",
    description: "Cards with an icon, a short title and a sentence.",
    fields: [
      heading(),
      { kind: "text", key: "intro", label: "Intro text", max: 400, rows: 2 },
      {
        kind: "list",
        key: "items",
        label: "Cards",
        itemLabel: "Card",
        titleKey: "title",
        min: 1,
        max: 12,
        newItem: () => ({ icon: "", title: "", text: "" }),
        fields: [
          { kind: "icon", key: "icon", label: "Icon" },
          { kind: "text", key: "title", label: "Title", max: 80, required: true },
          { kind: "text", key: "text", label: "Text", max: 400, rows: 2 },
        ],
      },
    ],
    create: () => ({ heading: "", intro: "", items: [{ icon: "", title: "", text: "" }] }),
  },

  process_steps: {
    label: "Steps (How it works)",
    description: "Numbered steps, each with a title and formatted text.",
    fields: [
      heading(),
      {
        kind: "list",
        key: "steps",
        label: "Steps",
        itemLabel: "Step",
        titleKey: "title",
        min: 1,
        max: 8,
        newItem: () => ({ title: "", html: "" }),
        fields: [
          { kind: "text", key: "title", label: "Title", max: 80, required: true },
          { kind: "richtext", key: "html", label: "Text" },
        ],
      },
    ],
    create: () => ({ heading: "", steps: [{ title: "", html: "" }] }),
  },

  testimonials: {
    label: "Customer reviews",
    description: "An overall rating box and review cards.",
    fields: [
      heading(),
      {
        kind: "group",
        key: "summary",
        label: "Overall rating box",
        hint: "Set the number of reviews to 0 to hide the box.",
        fields: [
          { kind: "text", key: "name", label: "Business name", max: 120 },
          { kind: "number", key: "rating", label: "Stars (0–5)", min: 0, max: 5, step: 0.1 },
          { kind: "number", key: "review_count", label: "Number of reviews", min: 0, max: 1_000_000 },
          { kind: "text", key: "source_label", label: "Source", max: 40, placeholder: "e.g. Google" },
          { kind: "link", key: "link", label: "Link to all reviews", hint: LINK_HINT },
        ],
      },
      {
        kind: "list",
        key: "items",
        label: "Reviews",
        itemLabel: "Review",
        titleKey: "name",
        max: 60,
        newItem: () => ({ name: "", rating: 5, date_label: "", text: "", reply: "", avatar_id: null }),
        fields: [
          { kind: "text", key: "name", label: "Name", max: 80, required: true },
          { kind: "number", key: "rating", label: "Stars (1–5)", min: 1, max: 5 },
          { kind: "text", key: "date_label", label: "When", max: 40, placeholder: "e.g. 2 months ago" },
          { kind: "text", key: "text", label: "Review", max: 3000, rows: 4 },
          { kind: "text", key: "reply", label: "Our reply (optional)", max: 3000, rows: 3 },
          { kind: "image", key: "avatar_id", label: "Profile picture (optional)" },
        ],
      },
    ],
    create: () => ({ heading: "", summary: { name: "", rating: 0, review_count: 0, source_label: "", link: "" }, items: [] }),
  },

  faq: {
    label: "Questions & answers",
    description: "Questions that open to show the answer.",
    fields: [
      heading(),
      {
        kind: "list",
        key: "items",
        label: "Questions",
        itemLabel: "Question",
        titleKey: "question",
        min: 1,
        max: 40,
        newItem: () => ({ question: "", answer_html: "" }),
        fields: [
          { kind: "text", key: "question", label: "Question", max: 200, required: true },
          { kind: "richtext", key: "answer_html", label: "Answer" },
        ],
      },
    ],
    create: () => ({ heading: "", items: [{ question: "", answer_html: "" }] }),
  },

  cta_banner: {
    label: "Call-to-action banner",
    description: "A coloured band with a heading, text and buttons.",
    fields: [
      { kind: "text", key: "heading", label: "Heading", max: 120, required: true },
      { kind: "text", key: "text", label: "Text", max: 400, rows: 2 },
      {
        kind: "list",
        key: "buttons",
        label: "Buttons",
        itemLabel: "Button",
        titleKey: "label",
        max: 3,
        newItem: () => ({ label: "", href: "", style: "solid" }),
        fields: [
          { kind: "text", key: "label", label: "Text", max: 40, required: true },
          { kind: "link", key: "href", label: "Link", hint: LINK_HINT },
          {
            kind: "select",
            key: "style",
            label: "Style",
            options: [
              { value: "solid", label: "Filled" },
              { value: "outline", label: "Outline" },
            ],
          },
        ],
      },
      { kind: "checkbox", key: "show_whatsapp", label: "Add a WhatsApp button", hint: "Uses the WhatsApp number from Site settings." },
    ],
    create: () => ({ heading: "", text: "", buttons: [], show_whatsapp: true }),
  },

  contact_form: {
    label: "Contact details & message form",
    description: "Phone, email, opening hours and map (from Site settings) next to a message form.",
    fields: [
      { kind: "text", key: "details_heading", label: "Contact details heading", max: 80 },
      { kind: "text", key: "form_heading", label: "Form heading", max: 80 },
      { kind: "text", key: "form_intro", label: "Form intro text", max: 300, rows: 2 },
      { kind: "text", key: "address_note", label: "Note under the address", max: 120, placeholder: "e.g. Visits by appointment only" },
      { kind: "checkbox", key: "show_map", label: "Show a Google map" },
    ],
    create: () => ({ details_heading: "Contact Us", form_heading: "Send Us A Message", form_intro: "", address_note: "", show_map: true }),
  },

  enquiry_form: {
    label: "Get a quote form",
    description: "A form where visitors describe what they need, without picking products first.",
    fields: [
      { kind: "text", key: "heading", label: "Heading", max: 120 },
      { kind: "text", key: "intro", label: "Intro text", max: 400, rows: 2 },
      { kind: "text", key: "submit_label", label: "Button text", max: 40 },
      { kind: "checkbox", key: "ask_company", label: "Ask for the company name" },
      { kind: "checkbox", key: "ask_quantity", label: "Ask for the quantity" },
    ],
    create: () => ({ heading: "Get a Free Quote", intro: "", submit_label: "Send Enquiry", ask_company: true, ask_quantity: true }),
  },
};

/** Short name for a section in the list: its heading, or the first picture's headline. */
export function sectionSummary(type: BuiltBlockType, props: Obj): string {
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const first = (list: unknown, key: string) => (Array.isArray(list) && list[0] ? str((list[0] as Obj)[key]) : "");
  return (
    str(props.heading) ||
    (type === "hero_slider" ? first(props.slides, "headline") : "") ||
    (type === "contact_form" ? str(props.form_heading) : "") ||
    ""
  );
}

export interface SectionTab {
  label: string;
  fields: FieldDef[];
}

/** Name of the tab for a section's plain fields (headings, text, options). */
export const MAIN_TAB = "Text & settings";

/**
 * Splits a section's fields into tabs so long sections need less scrolling:
 * every list or group (pictures, reviews, buttons…) gets its own tab named
 * after it, and everything else goes in "Text & settings". A field's `tab`
 * overrides this. The main tab comes first, the others in field order.
 */
export function sectionTabs(fields: FieldDef[]): SectionTab[] {
  const tabs: SectionTab[] = [];
  for (const f of fields) {
    const label = f.tab ?? (f.kind === "list" || f.kind === "group" ? f.label : MAIN_TAB);
    const tab = tabs.find((t) => t.label === label);
    if (tab) tab.fields.push(f);
    else tabs.push({ label, fields: [f] });
  }
  const main = tabs.findIndex((t) => t.label === MAIN_TAB);
  if (main > 0) tabs.unshift(...tabs.splice(main, 1));
  return tabs;
}

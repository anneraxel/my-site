/**
 * SAMPLE DATA — rows for public.categories and public.tags ("Collections").
 * Placeholder catalogue structure for VMOM; edit in the admin from Phase 3.
 */
import type { CategoryRow, TagRow } from "@/lib/types";
import { sampleId, SAMPLE_TIME } from "./ids";
import { sampleMedia } from "./media";

let categoryCount = 0;
function category(
  name: string,
  slug: string,
  description: string,
  parent_id: string | null,
  position: number,
): CategoryRow {
  categoryCount += 1;
  return {
    id: sampleId("c1", categoryCount),
    parent_id,
    name,
    slug,
    description,
    image_id: null,
    position,
    is_visible: true,
    seo_title: null,
    seo_description: null,
    created_at: SAMPLE_TIME,
    updated_at: SAMPLE_TIME,
  };
}

const apparel = category(
  "Apparel",
  "apparel",
  "Custom printed and embroidered T-shirts, polos, hoodies and jackets for teams, events and brands. Pick a style below and send us an enquiry for a free quote.",
  null,
  0,
);
const stickers = category(
  "Stickers & Labels",
  "stickers-labels",
  "Die-cut, kiss-cut, vinyl and transparent stickers, sticker sheets and product labels, printed in any shape and size.",
  null,
  1,
);
const gifts = {
  ...category(
    "Corporate Gifts",
    "corporate-gifts",
    "Branded drinkware, bags, stationery and giveaways your clients and team will actually use.",
    null,
    2,
  ),
  // From Rachelle's SEO sheet (Dec 2026); " | VMOM" is added automatically.
  seo_title: "Custom Corporate Gifts Singapore",
};
const packaging = category(
  "Packaging",
  "packaging",
  "Custom mailer boxes, premium rigid and magnetic gift boxes, folding cartons and paper bags that make every delivery feel special.",
  null,
  3,
);

/** [name, slug, description] per subcategory, in display order. */
const subcategories: [CategoryRow, [string, string, string][]][] = [
  [
    apparel,
    [
      ["T-Shirts", "t-shirts", "Cotton and dri-fit tees, printed with your design."],
      ["Polo Shirts", "polo-shirts", "Smart polos with embroidered or printed logos."],
      ["Hoodies", "hoodies", "Warm, comfortable hoodies for teams and merch drops."],
      ["Long-Sleeve Tees", "long-sleeve-tees", "Long-sleeve T-shirts for cooler days and uniforms."],
      ["Jackets & Outerwear", "jackets-outerwear", "Windbreakers and jackets with your logo."],
    ],
  ],
  [
    stickers,
    [
      ["Die-Cut Stickers", "die-cut-stickers", "Stickers cut to the exact shape of your artwork."],
      ["Kiss-Cut Stickers", "kiss-cut-stickers", "Easy-peel stickers on a square backing."],
      ["Sticker Sheets", "sticker-sheets", "Several designs on one sheet, perfect for packs."],
      ["Vinyl Stickers", "vinyl-stickers", "Waterproof, outdoor-ready vinyl stickers."],
      ["Transparent Stickers", "transparent-stickers", "Clear stickers for windows, bottles and packaging."],
      ["Product Labels", "product-labels", "Labels for jars, bottles, boxes and bags."],
      ["Roll Labels", "roll-labels", "Labels on rolls for fast hand or machine application."],
    ],
  ],
  [
    gifts,
    [
      ["Drinkware", "drinkware", "Mugs, tumblers and bottles with your logo."],
      ["Tote Bags", "tote-bags", "Canvas and non-woven bags for events and retail."],
      ["Notebooks & Stationery", "notebooks-stationery", "Notebooks, pens and desk items for the office."],
      ["Lanyards", "lanyards", "Printed lanyards for events, staff and visitors."],
      ["Umbrellas", "umbrellas", "Branded umbrellas for rainy-day marketing."],
    ],
  ],
  [
    packaging,
    [
      ["Mailer Boxes", "mailer-boxes", "Sturdy printed boxes for shipping and gifting."],
      ["Rigid Gift Boxes", "rigid-gift-boxes", "Premium hard boxes with a luxury feel."],
      ["Magnetic Closure Boxes", "magnetic-closure-boxes", "Gift boxes with a hidden magnetic flap."],
      ["Folding Carton Boxes", "folding-carton-boxes", "Light, flat-packed boxes for retail products."],
      ["Paper Bags", "paper-bags", "Branded paper bags for shops and events."],
    ],
  ],
];

export const sampleCategories: CategoryRow[] = [
  apparel,
  stickers,
  gifts,
  packaging,
  ...subcategories.flatMap(([parent, children]) =>
    children.map(([name, slug, description], i) => category(name, slug, description, parent.id, i)),
  ),
];

// Categories with a sample picture in /public/media/categories/<slug>.svg
for (const cat of sampleCategories) {
  const picture = sampleMedia.find((m) => m.storage_path === `categories/${cat.slug}.svg`);
  if (picture) cat.image_id = picture.id;
}

let tagCount = 0;
function tag(name: string, slug: string, description: string, layout: TagRow["layout"], position: number): TagRow {
  tagCount += 1;
  return {
    id: sampleId("d1", tagCount),
    name,
    slug,
    description,
    layout,
    position,
    is_visible: true,
    seo_title: null,
    seo_description: null,
    created_at: SAMPLE_TIME,
    updated_at: SAMPLE_TIME,
  };
}

export const sampleTags: TagRow[] = [
  tag(
    "Best Sellers",
    "best-sellers",
    "The products our customers order most, from custom T-shirts to corporate gifts. A great place to start if you're not sure what to choose.",
    "ranked",
    0,
  ),
  tag("New Arrivals", "new-arrivals", "The latest additions to our range.", "grid", 1),
  tag("Eco-Friendly", "eco-friendly", "Recycled, reusable and sustainable options.", "grid", 2),
  tag("Event Giveaways", "event-giveaways", "Affordable items for conferences, launches and fairs.", "grid", 3),
];

/** Look up a sample category id by slug (used by other sample files). */
export const sampleCategoryId = (slug: string) => {
  const found = sampleCategories.find((c) => c.slug === slug);
  if (!found) throw new Error(`Unknown sample category: ${slug}`);
  return found.id;
};

export const sampleTagId = (slug: string) => {
  const found = sampleTags.find((t) => t.slug === slug);
  if (!found) throw new Error(`Unknown sample collection: ${slug}`);
  return found.id;
};

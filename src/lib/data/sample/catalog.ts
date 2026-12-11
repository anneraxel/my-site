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
  "Custom printed and embroidered T-shirts, polos and hoodies for teams, events and brands.",
  null,
  0,
);
const stickers = category(
  "Stickers & Labels",
  "stickers-labels",
  "Die-cut stickers, sticker sheets and product labels in any shape and size.",
  null,
  1,
);
const gifts = category(
  "Corporate Gifts",
  "corporate-gifts",
  "Branded drinkware, bags and stationery your clients and team will actually use.",
  null,
  2,
);
const packaging = category(
  "Packaging",
  "packaging",
  "Mailer boxes, paper bags and wrapping that make every delivery feel special.",
  null,
  3,
);

export const sampleCategories: CategoryRow[] = [
  apparel,
  stickers,
  gifts,
  packaging,
  category("T-Shirts", "t-shirts", "Cotton and dri-fit tees, printed with your design.", apparel.id, 0),
  category("Polo Shirts", "polo-shirts", "Smart polos with embroidered or printed logos.", apparel.id, 1),
  category("Hoodies", "hoodies", "Warm, comfortable hoodies for teams and merch drops.", apparel.id, 2),
  category("Die-Cut Stickers", "die-cut-stickers", "Stickers cut to the exact shape of your artwork.", stickers.id, 0),
  category("Sticker Sheets", "sticker-sheets", "Several designs on one sheet, perfect for packs.", stickers.id, 1),
  category("Product Labels", "product-labels", "Labels for jars, bottles, boxes and bags.", stickers.id, 2),
  category("Drinkware", "drinkware", "Mugs, tumblers and bottles with your logo.", gifts.id, 0),
  category("Tote Bags", "tote-bags", "Canvas and non-woven bags for events and retail.", gifts.id, 1),
  category("Notebooks & Stationery", "notebooks-stationery", "Notebooks, pens and desk items for the office.", gifts.id, 2),
  category("Mailer Boxes", "mailer-boxes", "Sturdy printed boxes for shipping and gifting.", packaging.id, 0),
  category("Paper Bags", "paper-bags", "Branded paper bags for shops and events.", packaging.id, 1),
];

// Categories with a sample picture in /public/media/categories/<slug>.svg
for (const cat of sampleCategories) {
  const picture = sampleMedia.find((m) => m.storage_path === `categories/${cat.slug}.svg`);
  if (picture) cat.image_id = picture.id;
}

let tagCount = 0;
function tag(name: string, slug: string, description: string, position: number): TagRow {
  tagCount += 1;
  return {
    id: sampleId("d1", tagCount),
    name,
    slug,
    description,
    position,
    is_visible: true,
    seo_title: null,
    seo_description: null,
    created_at: SAMPLE_TIME,
    updated_at: SAMPLE_TIME,
  };
}

export const sampleTags: TagRow[] = [
  tag("Best Sellers", "best-sellers", "Our customers' favourite products.", 0),
  tag("New Arrivals", "new-arrivals", "The latest additions to our range.", 1),
  tag("Eco-Friendly", "eco-friendly", "Recycled, reusable and sustainable options.", 2),
  tag("Event Giveaways", "event-giveaways", "Affordable items for conferences, launches and fairs.", 3),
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

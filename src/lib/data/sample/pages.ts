/**
 * SAMPLE DATA — rows for public.pages.
 * "home" and "contact" are system pages (they exist in the migration).
 * The homepage layout follows the design Rachelle chose (modelled on the
 * reference site's catalogue page); all copy here is original placeholder text.
 */
import type { BlockRow, PageRow } from "@/lib/types";
import { sampleId, SAMPLE_TIME } from "./ids";
import { sampleCategoryId, sampleTagId } from "./catalog";

function page(n: number, slug: string, title: string, is_system: boolean, blocks: BlockRow[] = []): PageRow {
  return {
    id: sampleId("e1", n),
    slug,
    title,
    is_system,
    status: "published",
    content: { blocks },
    seo_title: null,
    seo_description: null,
    og_image_id: null,
    published_at: SAMPLE_TIME,
    created_by: null,
    updated_by: null,
    created_at: SAMPLE_TIME,
    updated_at: SAMPLE_TIME,
  };
}

const homeBlocks: BlockRow[] = [
  {
    id: "home-intro",
    type: "rich_text",
    visible: true,
    props: {
      heading: "Custom T-Shirt Printing",
      style: "callout",
      html:
        "<p>Need <strong>custom T-shirts</strong> for your team, event or brand? Pick a style below, " +
        "add it to your <strong>enquiry list</strong> and we'll send you a <strong>free quote</strong>.</p>" +
        '<p>✅ Working with a set budget? Try <a href="/products?sort=price_asc">Shop by Budget</a>.</p>',
    },
  },
  {
    id: "home-categories",
    type: "category_grid",
    visible: true,
    props: {
      heading: "",
      style: "circles",
      show_counts: true,
      category_ids: [
        "t-shirts",
        "polo-shirts",
        "hoodies",
        "die-cut-stickers",
        "sticker-sheets",
        "mailer-boxes",
        "drinkware",
        "tote-bags",
      ].map(sampleCategoryId),
    },
  },
  {
    id: "home-best-sellers",
    type: "product_row",
    visible: true,
    props: {
      heading: "Best Sellers",
      source: "tag",
      tag_id: sampleTagId("best-sellers"),
      limit: 5,
      show_count: true,
      see_more_label: "See more",
    },
  },
  {
    id: "home-new-arrivals",
    type: "product_row",
    visible: true,
    props: {
      heading: "New Arrivals",
      source: "tag",
      tag_id: sampleTagId("new-arrivals"),
      sort: "newest",
      limit: 5,
      show_count: true,
      see_more_label: "See more",
    },
  },
];

export const samplePages: PageRow[] = [
  page(1, "home", "Home", true, homeBlocks),
  page(2, "contact", "Contact Us", true),
  page(3, "about-us", "About Us", false),
  page(4, "printing-services", "Printing Services", false),
  page(5, "how-to-order", "How to Order", false),
  page(6, "faqs", "FAQs", false),
  page(7, "recent-projects", "Recent Projects", false),
];

export const samplePageId = (slug: string) => {
  const found = samplePages.find((p) => p.slug === slug);
  if (!found) throw new Error(`Unknown sample page: ${slug}`);
  return found.id;
};

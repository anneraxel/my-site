/**
 * SAMPLE DATA — rows for public.pages.
 * "home" and "contact" are system pages (they exist in the migration).
 * Homepage sections are filled in during Phase 2, step 2.
 */
import type { PageRow } from "@/lib/types";
import { sampleId, SAMPLE_TIME } from "./ids";

function page(n: number, slug: string, title: string, is_system: boolean): PageRow {
  return {
    id: sampleId("e1", n),
    slug,
    title,
    is_system,
    status: "published",
    content: { blocks: [] },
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

export const samplePages: PageRow[] = [
  page(1, "home", "Home", true),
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

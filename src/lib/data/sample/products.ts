/**
 * SAMPLE DATA — rows for public.products and its child tables
 * (product_categories, product_tags, product_images, product_specs).
 * As Rachelle asked: placeholder T-shirts named "T-Shirt 1" ... "T-Shirt 10",
 * all priced from $9.90 per piece. Replace with real products in the admin.
 */
import type {
  ProductCategoryRow,
  ProductImageRow,
  ProductRow,
  ProductSpecRow,
  ProductTagRow,
} from "@/lib/types";
import { sampleId, SAMPLE_TIME } from "./ids";
import { sampleCategoryId, sampleTagId } from "./catalog";
import { sampleMediaId } from "./media";

interface SampleProduct {
  colour: string;
  gsm: number;
  material: string;
  colours: number;
  sizes: string;
  tags: string[];
  badge: string | null;
  publishedDay: number; // day of December 2026, used for "newest" sorting
}

const list: SampleProduct[] = [
  { colour: "White", gsm: 180, material: "100% cotton", colours: 24, sizes: "XS–5XL", tags: ["best-sellers"], badge: "Best Seller", publishedDay: 1 },
  { colour: "Black", gsm: 180, material: "100% cotton", colours: 24, sizes: "XS–5XL", tags: ["best-sellers"], badge: "Best Seller", publishedDay: 1 },
  { colour: "Navy", gsm: 160, material: "Cotton blend", colours: 18, sizes: "XS–3XL", tags: ["best-sellers", "event-giveaways"], badge: "Best Seller", publishedDay: 2 },
  { colour: "Red", gsm: 150, material: "Dri-fit polyester", colours: 15, sizes: "XS–3XL", tags: ["best-sellers", "event-giveaways"], badge: "Best Seller", publishedDay: 2 },
  { colour: "Maroon", gsm: 200, material: "Heavy cotton", colours: 12, sizes: "S–4XL", tags: ["best-sellers"], badge: "Best Seller", publishedDay: 3 },
  { colour: "Royal blue", gsm: 160, material: "100% cotton", colours: 20, sizes: "XS–5XL", tags: ["best-sellers"], badge: "Best Seller", publishedDay: 3 },
  { colour: "Sky blue", gsm: 140, material: "Recycled polyester", colours: 10, sizes: "XS–3XL", tags: ["eco-friendly", "event-giveaways"], badge: null, publishedDay: 4 },
  { colour: "Yellow", gsm: 180, material: "Organic cotton", colours: 14, sizes: "XS–3XL", tags: ["eco-friendly"], badge: null, publishedDay: 5 },
  { colour: "Forest green", gsm: 220, material: "Oversized heavy cotton", colours: 8, sizes: "S–3XL", tags: ["new-arrivals"], badge: "New", publishedDay: 9 },
  { colour: "Grey melange", gsm: 210, material: "Cotton blend", colours: 6, sizes: "XS–3XL", tags: ["new-arrivals"], badge: "New", publishedDay: 10 },
];

export const sampleProducts: ProductRow[] = [];
export const sampleProductCategories: ProductCategoryRow[] = [];
export const sampleProductTags: ProductTagRow[] = [];
export const sampleProductImages: ProductImageRow[] = [];
export const sampleProductSpecs: ProductSpecRow[] = [];

const tshirtsCategory = sampleCategoryId("t-shirts");
const apparelCategory = sampleCategoryId("apparel");

list.forEach((p, i) => {
  const n = i + 1;
  const id = sampleId("b1", n);
  const published = `2026-12-${String(p.publishedDay).padStart(2, "0")}T09:00:00Z`;

  sampleProducts.push({
    id,
    name: `T-Shirt ${n}`,
    slug: `t-shirt-${n}`,
    code: `VM-TS${String(n).padStart(3, "0")}`,
    short_description: `${p.gsm} gsm · ${p.material} · ${p.colours} colours · ${p.sizes}`,
    description:
      `<p>A comfortable ${p.material.toLowerCase()} T-shirt that takes print beautifully. ` +
      `Shown here in ${p.colour.toLowerCase()}; available in ${p.colours} colours.</p>` +
      `<ul><li>Screen print, DTF or embroidery</li><li>Your logo on front, back or sleeve</li>` +
      `<li>Individual packing available</li></ul>`,
    price_from: 9.9,
    price_suffix: "/pc",
    min_order_qty: 20,
    lead_time: "7–10 working days",
    badge: p.badge,
    is_featured: p.tags.includes("best-sellers"),
    sort_order: i,
    status: "published",
    seo_title: null,
    seo_description: null,
    og_image_id: null,
    published_at: published,
    created_by: null,
    updated_by: null,
    created_at: SAMPLE_TIME,
    updated_at: SAMPLE_TIME,
  });

  sampleProductCategories.push(
    { product_id: id, category_id: tshirtsCategory, is_primary: true },
    { product_id: id, category_id: apparelCategory, is_primary: false },
  );
  for (const tag of p.tags) sampleProductTags.push({ product_id: id, tag_id: sampleTagId(tag) });

  sampleProductImages.push({
    id: sampleId("b2", n),
    product_id: id,
    media_id: sampleMediaId(`products/tshirt-${n}.svg`),
    position: 0,
    alt_text: `T-Shirt ${n} in ${p.colour.toLowerCase()}`,
  });

  [
    // The first two specs are shown as small tags on product cards.
    ["Colours", `${p.colours} colours`],
    ["Sizes", p.sizes],
    ["Material", p.material],
    ["Weight", `${p.gsm} gsm`],
    ["Print methods", "Screen print, DTF, embroidery"],
  ].forEach(([label, value], position) =>
    sampleProductSpecs.push({ id: sampleId("b3", n * 10 + position), product_id: id, label, value, position }),
  );
});

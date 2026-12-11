/**
 * SAMPLE DATA — rows for public.products and its child tables
 * (product_categories, product_tags, product_images, product_specs).
 * As Rachelle asked: placeholder T-shirts named "T-Shirt 1" ... "T-Shirt 10"
 * priced from $9.90 per piece, and polo shirts "Polo Shirt 1" ... "Polo Shirt 10".
 * Polo prices ($12.90) are an assumption; Polo Shirt 9 and 10 are custom-made
 * (no fixed price, shown as "Request a quote"). Replace with real products in the admin.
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
  price?: number | null; // overrides the family price; null = request a quote
}

interface ProductFamily {
  /** Two-letter id prefix group so ids never clash between families. */
  idGroup: number;
  name: string; // "T-Shirt" -> "T-Shirt 1"
  slug: string; // "t-shirt" -> "t-shirt-1"
  codePrefix: string;
  image: string; // "tshirt" -> products/tshirt-1.svg
  colourImage: string; // second gallery picture
  category: string;
  price: number;
  minOrder: number;
  leadTime: string;
  printMethods: string;
  describe: (p: SampleProduct) => string;
  items: SampleProduct[];
}

const families: ProductFamily[] = [
  {
    idGroup: 0,
    name: "T-Shirt",
    slug: "t-shirt",
    codePrefix: "VM-TS",
    image: "tshirt",
    colourImage: "products/tshirt-colours.svg",
    category: "t-shirts",
    price: 9.9,
    minOrder: 20,
    leadTime: "7–10 working days",
    printMethods: "Screen print, DTF, embroidery",
    describe: (p) =>
      `<p>A comfortable ${p.material.toLowerCase()} T-shirt that takes print beautifully. ` +
      `Shown here in ${p.colour.toLowerCase()}; available in ${p.colours} colours.</p>` +
      `<p>Great for team uniforms, events and giveaways. Tell us your design, quantity and ` +
      `deadline and we will send you a quote.</p>`,
    items: [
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
    ],
  },
  {
    idGroup: 1,
    name: "Polo Shirt",
    slug: "polo-shirt",
    codePrefix: "VM-PS",
    image: "polo",
    colourImage: "products/polo-colours.svg",
    category: "polo-shirts",
    price: 12.9,
    minOrder: 20,
    leadTime: "10–14 working days",
    printMethods: "Embroidery, screen print, heat transfer",
    describe: (p) =>
      p.price === null
        ? `<p>A fully custom-made polo shirt: we cut and sew it to your own design, colours ` +
          `and fit, in ${p.material.toLowerCase()}. Ideal for corporate uniforms, sports teams ` +
          `and events where you want a look nobody else has.</p>` +
          `<p>Send us your idea or artwork and we will prepare a quote and a mock-up for you.</p>`
        : `<p>A smart ${p.material.toLowerCase()} polo shirt with a ribbed collar and two-button ` +
          `placket. Shown here in ${p.colour.toLowerCase()}; available in ${p.colours} colours.</p>` +
          `<p>Perfect for company uniforms, events and staff wear. Add your logo with neat ` +
          `embroidery or a crisp print on the chest, sleeve or back.</p>`,
    items: [
      { colour: "Royal blue", gsm: 200, material: "Honeycomb cotton", colours: 20, sizes: "XS–5XL", tags: ["best-sellers"], badge: "Best Seller", publishedDay: 2 },
      { colour: "Maroon", gsm: 200, material: "Honeycomb cotton", colours: 20, sizes: "XS–5XL", tags: [], badge: null, publishedDay: 2 },
      { colour: "Sky blue", gsm: 160, material: "Dri-fit polyester", colours: 16, sizes: "XS–3XL", tags: ["event-giveaways"], badge: null, publishedDay: 3 },
      { colour: "Khaki", gsm: 220, material: "Cotton pique", colours: 12, sizes: "S–4XL", tags: [], badge: null, publishedDay: 4 },
      { colour: "Navy", gsm: 200, material: "Cotton pique", colours: 18, sizes: "XS–5XL", tags: ["best-sellers"], badge: "Best Seller", publishedDay: 4 },
      { colour: "Beige", gsm: 180, material: "Recycled polyester", colours: 10, sizes: "XS–3XL", tags: ["eco-friendly"], badge: null, publishedDay: 5 },
      { colour: "Grey", gsm: 180, material: "Cotton blend", colours: 14, sizes: "XS–3XL", tags: [], badge: null, publishedDay: 6 },
      { colour: "Charcoal", gsm: 220, material: "Cotton pique", colours: 12, sizes: "S–4XL", tags: ["new-arrivals"], badge: "New", publishedDay: 8 },
      { colour: "Custom sublimation print", gsm: 160, material: "Dri-fit polyester", colours: 99, sizes: "XS–5XL", tags: ["new-arrivals"], badge: "Custom-Made", publishedDay: 11, price: null },
      { colour: "Custom colour panels", gsm: 200, material: "Cotton pique", colours: 99, sizes: "XS–5XL", tags: [], badge: "Custom-Made", publishedDay: 7, price: null },
    ],
  },
];

export const sampleProducts: ProductRow[] = [];
export const sampleProductCategories: ProductCategoryRow[] = [];
export const sampleProductTags: ProductTagRow[] = [];
export const sampleProductImages: ProductImageRow[] = [];
export const sampleProductSpecs: ProductSpecRow[] = [];

const apparelCategory = sampleCategoryId("apparel");

for (const family of families) {
  const categoryId = sampleCategoryId(family.category);

  family.items.forEach((p, i) => {
    const n = i + 1;
    // Unique number per product across families: 1–10 T-shirts, 101–110 polos …
    const key = family.idGroup * 100 + n;
    const id = sampleId("b1", key);
    const name = `${family.name} ${n}`;
    const published = `2026-12-${String(p.publishedDay).padStart(2, "0")}T09:00:00Z`;
    const isCustom = p.price === null;
    const colourText = isCustom ? "Any colour you like" : `${p.colours} colours`;

    sampleProducts.push({
      id,
      name,
      slug: `${family.slug}-${n}`,
      code: `${family.codePrefix}${String(n).padStart(3, "0")}`,
      short_description: `${p.gsm} gsm · ${p.material} · ${colourText} · ${p.sizes}`,
      description: family.describe(p),
      price_from: p.price === undefined ? family.price : p.price,
      price_suffix: "/pc",
      min_order_qty: isCustom ? 50 : family.minOrder,
      lead_time: isCustom ? "3–4 weeks" : family.leadTime,
      badge: p.badge,
      is_featured: p.tags.includes("best-sellers"),
      sort_order: key,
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
      { product_id: id, category_id: categoryId, is_primary: true },
      { product_id: id, category_id: apparelCategory, is_primary: false },
    );
    for (const tag of p.tags) sampleProductTags.push({ product_id: id, tag_id: sampleTagId(tag) });

    sampleProductImages.push(
      {
        id: sampleId("b2", key * 10),
        product_id: id,
        media_id: sampleMediaId(`products/${family.image}-${n}.svg`),
        position: 0,
        alt_text: `${name} in ${p.colour.toLowerCase()}`,
      },
      {
        id: sampleId("b2", key * 10 + 1),
        product_id: id,
        media_id: sampleMediaId(family.colourImage),
        position: 1,
        alt_text: `${family.name} colour range`,
      },
    );

    [
      // The first two specs are shown as small tags on product cards.
      ["Colours", colourText],
      ["Sizes", p.sizes],
      ["Material", p.material],
      ["Weight", `${p.gsm} gsm`],
      ["Print methods", family.printMethods],
    ].forEach(([label, value], position) =>
      sampleProductSpecs.push({ id: sampleId("b3", key * 10 + position), product_id: id, label, value, position }),
    );
  });
}

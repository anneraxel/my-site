import { z } from "zod";
import type { ImageData } from "@/lib/data/media";
import type { EnquiryProductData } from "@/lib/data/products";
import { calculateQuote, type Quote, type TaxSettings } from "@/lib/pricing";

/** What the browser sends about each item in its enquiry list (never prices). */
export const enquiryItemInputSchema = z.object({
  product_id: z.uuid(),
  quantity: z.number().int().min(1).max(1_000_000),
  option_id: z.uuid().nullable().default(null),
  custom_request: z.string().trim().max(800).default(""),
});
export const enquiryItemsInputSchema = z.array(enquiryItemInputSchema).max(50);
export type EnquiryItemInput = z.infer<typeof enquiryItemInputSchema>;

/** One row of the enquiry list, with prices worked out on the server. */
export interface EnquiryLine {
  product_id: string;
  /** "priced": an exact website price; "quote": we reply with a price; "unavailable": product removed. */
  status: "priced" | "quote" | "unavailable";
  name: string;
  href: string | null;
  image: ImageData | null;
  quantity: number;
  option: { name: string; method: string } | null;
  custom_request: string;
  lead_time: string | null;
  quote: Quote | null;
}

export function buildEnquiryLines(
  items: EnquiryItemInput[],
  products: EnquiryProductData[],
  tax: TaxSettings,
): EnquiryLine[] {
  return items.map((item) => {
    const product = products.find((p) => p.id === item.product_id);
    if (!product) {
      return {
        product_id: item.product_id,
        status: "unavailable",
        name: "This product is no longer available",
        href: null,
        image: null,
        quantity: item.quantity,
        option: null,
        custom_request: "",
        lead_time: null,
        quote: null,
      };
    }
    const option = item.option_id ? (product.priceOptions.find((o) => o.id === item.option_id) ?? null) : null;
    const unitPrice = option?.tiers.find((t) => t.qty === item.quantity)?.price ?? null;
    const quote = unitPrice != null && !item.custom_request ? calculateQuote(unitPrice, item.quantity, tax) : null;
    return {
      product_id: product.id,
      status: quote ? "priced" : "quote",
      name: product.name,
      href: `/products/${product.slug}`,
      image: product.cover,
      quantity: item.quantity,
      option: option && !item.custom_request ? { name: option.name, method: option.method } : null,
      custom_request: item.custom_request,
      lead_time: product.lead_time,
      quote,
    };
  });
}

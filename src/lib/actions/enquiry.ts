"use server";

import { getProductsForEnquiry } from "@/lib/data/products";
import { getSiteSettings } from "@/lib/data/settings";
import { buildEnquiryLines, enquiryItemsInputSchema, type EnquiryLine } from "@/lib/enquiry/lines";
import { formatPrice } from "@/lib/format";
import { enquirySubmitSchema, type EnquiryFieldErrors } from "@/lib/validation/enquiry";

/**
 * Public actions for the enquiry list. Visitors are not logged in, so there
 * is no role check; everything the browser sends is validated with Zod and
 * prices are always recalculated here from the database.
 */

async function linesFor(items: { product_id: string; quantity: number; option_id: string | null; custom_request: string }[]) {
  const [products, settings] = await Promise.all([
    getProductsForEnquiry(items.map((i) => i.product_id)),
    getSiteSettings(),
  ]);
  return { lines: buildEnquiryLines(items, products, settings.tax), settings };
}

/** Current names, pictures and prices for the items in a visitor's enquiry list. */
export async function getEnquiryLines(
  input: unknown,
): Promise<{ ok: true; lines: EnquiryLine[] } | { ok: false; error: string }> {
  const parsed = enquiryItemsInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Your enquiry list could not be read. Please refresh the page." };
  const { lines } = await linesFor(parsed.data);
  return { ok: true, lines };
}

export type SubmitEnquiryResult =
  | { ok: true; reference: string }
  | { ok: false; error: string; fieldErrors?: EnquiryFieldErrors; notConnected?: boolean };

export async function submitEnquiry(input: unknown): Promise<SubmitEnquiryResult> {
  const parsed = enquirySubmitSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: EnquiryFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof EnquiryFieldErrors;
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors };
  }
  const data = parsed.data;

  const { lines, settings } = await linesFor(data.items);
  if (lines.some((l) => l.status === "unavailable")) {
    return { ok: false, error: "One of the products is no longer available. Please remove it and try again." };
  }

  const money = (n: number) => formatPrice(n, settings.currency);
  const taxText = settings.tax.enabled ? ` incl. ${settings.tax.label}` : "";
  // What the team sees for each product in the enquiries inbox (built here, not by the browser).
  const payload = {
    name: data.name,
    email: data.email,
    phone: data.phone,
    company: data.company,
    deadline: data.deadline,
    message: data.message || `Enquiry for ${lines.length} product${lines.length === 1 ? "" : "s"} from the website.`,
    source_path: "/enquiry",
    items: lines.map((line) => ({
      product_id: line.product_id,
      quantity: line.quantity,
      notes: (line.custom_request
        ? `Custom request: ${line.custom_request}`
        : line.quote && line.option
          ? `Logo option: ${line.option.name}. Website price: ${money(line.quote.unitWithTax)}/pc${taxText}, total ${money(line.quote.totalWithTax)}${taxText}.`
          : line.option
            ? `Logo option: ${line.option.name}. Quote requested.`
            : "Quote requested."
      ).slice(0, 1000),
    })),
  };

  if (data.website) {
    // Spam robot: pretend nothing happened.
    return { ok: false, error: "Sorry, your enquiry could not be sent. Please contact us directly." };
  }

  // NOT CONNECTED YET (Phase 4): this will call public.submit_enquiry(payload)
  // in Supabase and return the reference number it creates.
  void payload;
  return {
    ok: false,
    notConnected: true,
    error:
      "Sending enquiries is not switched on yet. It will work once the website is connected to its database. " +
      "Your enquiry list has been kept.",
  };
}

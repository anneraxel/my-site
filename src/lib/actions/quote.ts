"use server";

import { quoteRequestSchema, type QuoteFieldErrors } from "@/lib/validation/quote";

export type QuoteResult =
  | { ok: true; reference: string }
  | { ok: false; error: string; fieldErrors?: QuoteFieldErrors; notConnected?: boolean };

/**
 * Public action for the "get a quote" section. Validated with Zod; visitors are
 * not logged in, so there is no role check.
 */
export async function sendQuoteRequest(input: unknown): Promise<QuoteResult> {
  const parsed = quoteRequestSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: QuoteFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof QuoteFieldErrors;
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors };
  }
  const data = parsed.data;
  if (data.website) {
    return { ok: false, error: "Sorry, your enquiry could not be sent. Please contact us another way." };
  }

  // Saved like an enquiry with no products (company and quantity go into the message).
  const extra = [data.company && `Company: ${data.company}`, data.quantity && `Quantity: ${data.quantity}`].filter(Boolean);
  const payload = {
    name: data.name,
    email: data.email,
    phone: data.phone,
    message: extra.length ? `${extra.join("\n")}\n\n${data.message}` : data.message,
    source_path: data.source_path,
    items: [],
  };

  // NOT CONNECTED YET (Phase 4): this will call public.submit_enquiry(payload) in Supabase.
  void payload;
  return {
    ok: false,
    notConnected: true,
    error: "Sending enquiries is not switched on yet. It will work once the website is connected to its database.",
  };
}

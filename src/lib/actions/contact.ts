"use server";

import { contactMessageSchema, type ContactFieldErrors } from "@/lib/validation/contact";

export type ContactResult =
  | { ok: true; reference: string }
  | { ok: false; error: string; fieldErrors?: ContactFieldErrors; notConnected?: boolean };

/**
 * Public action for the contact page form. Validated with Zod; visitors are
 * not logged in, so there is no role check.
 */
export async function sendContactMessage(input: unknown): Promise<ContactResult> {
  const parsed = contactMessageSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: ContactFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof ContactFieldErrors;
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors };
  }
  const data = parsed.data;
  if (data.website) {
    return { ok: false, error: "Sorry, your message could not be sent. Please contact us another way." };
  }

  // Saved like an enquiry with no products (the enquiries table has no subject column).
  const payload = {
    name: data.name,
    email: data.email,
    phone: data.phone,
    message: `Subject: ${data.subject}\n\n${data.message}`,
    source_path: "/contact",
    items: [],
  };

  // NOT CONNECTED YET (Phase 4): this will call public.submit_enquiry(payload) in Supabase.
  void payload;
  return {
    ok: false,
    notConnected: true,
    error: "Sending messages is not switched on yet. It will work once the website is connected to its database.",
  };
}

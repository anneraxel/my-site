import { z } from "zod";
import { contactMessageSchema } from "./contact";

/** The "get a quote" section form. Saved as an enquiry without products once the database is connected. */
export const quoteRequestSchema = contactMessageSchema.pick({ name: true, email: true, phone: true, website: true }).extend({
  company: z.string().trim().max(160, "Company name is too long").default(""),
  quantity: z
    .string()
    .trim()
    .max(20, "Quantity is too long")
    .regex(/^\d*$/, "Please use numbers only")
    .default(""),
  message: z.string().trim().min(1, "Please tell us what you would like made").max(4800, "Message is too long"),
  /** Page the form was sent from, e.g. "/about-us". */
  source_path: z.string().trim().max(300).regex(/^\/[^\s]*$/).default("/"),
});

export type QuoteRequest = z.infer<typeof quoteRequestSchema>;
export type QuoteFieldErrors = Partial<Record<keyof QuoteRequest, string>>;

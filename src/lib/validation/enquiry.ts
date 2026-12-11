import { z } from "zod";
import { enquiryItemsInputSchema } from "@/lib/enquiry/lines";

/** The "Submit details" form on /enquiry. Same rules as public.enquiries in the database. */
export const enquiryContactSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(120, "Name is too long"),
  email: z
    .string()
    .trim()
    .max(254, "Email is too long")
    .regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, "Please enter a valid email address"),
  phone: z.string().trim().max(40, "Phone number is too long").default(""),
  company: z.string().trim().max(160, "Company name is too long").default(""),
  deadline: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Please pick a date")
    .default(""),
  message: z.string().trim().max(5000, "Message is too long").default(""),
  /** Hidden "website" field: people never fill it in, spam robots often do. */
  website: z.string().max(200).default(""),
});

export const enquirySubmitSchema = enquiryContactSchema.extend({
  items: enquiryItemsInputSchema.min(1, "Your enquiry list is empty"),
});

export type EnquiryContact = z.infer<typeof enquiryContactSchema>;
export type EnquiryFieldErrors = Partial<Record<keyof EnquiryContact | "items", string>>;

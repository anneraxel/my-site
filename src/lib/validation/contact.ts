import { z } from "zod";

/** The contact page form. Saved as an enquiry (without products) once the database is connected. */
export const contactMessageSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(120, "Name is too long"),
  email: z
    .string()
    .trim()
    .max(254, "Email is too long")
    .regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, "Please enter a valid email address"),
  phone: z
    .string()
    .trim()
    .min(6, "Please enter your contact number")
    .max(40, "Contact number is too long")
    .regex(/^[\d\s+()-]+$/, "Please use numbers only"),
  subject: z.string().trim().min(1, "Please enter a subject").max(150, "Subject is too long"),
  message: z.string().trim().min(1, "Please write your message").max(4800, "Message is too long"),
  /** Hidden "website" field: people never fill it in, spam robots often do. */
  website: z.string().max(200).default(""),
});

export type ContactMessage = z.infer<typeof contactMessageSchema>;
export type ContactFieldErrors = Partial<Record<keyof ContactMessage, string>>;

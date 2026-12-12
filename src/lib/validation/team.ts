import { z } from "zod";
import { appRoleSchema } from "@/lib/auth-roles";

/** Enquiry inbox and team (users & roles) forms. */

export const ENQUIRY_STATUSES = ["new", "in_progress", "quoted", "won", "closed", "spam"] as const;
export const ENQUIRY_STATUS_LABELS: Record<(typeof ENQUIRY_STATUSES)[number], string> = {
  new: "New",
  in_progress: "In progress",
  quoted: "Quote sent",
  won: "Won",
  closed: "Closed",
  spam: "Spam",
};

export const enquiryUpdateSchema = z.object({
  id: z.uuid(),
  status: z.enum(ENQUIRY_STATUSES),
  assigned_to: z.uuid().nullable(),
  internal_notes: z.string().trim().max(10000, "Notes are too long"),
});
export type EnquiryUpdateValues = z.input<typeof enquiryUpdateSchema>;

export const inviteUserSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "Email is too long")
    .regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, "Please enter a valid email address"),
  full_name: z.string().trim().min(1, "Please enter their name").max(120, "Name is too long"),
  role: appRoleSchema,
});
export type InviteUserValues = z.input<typeof inviteUserSchema>;

export const changeRoleSchema = z.object({ id: z.uuid(), role: appRoleSchema });
export const setActiveSchema = z.object({ id: z.uuid(), is_active: z.boolean() });

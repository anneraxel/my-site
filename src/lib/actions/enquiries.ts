"use server";

import { requireRole } from "@/lib/auth";
import { enquiryExists, getEnquiryAssignees } from "@/lib/data/admin";
import { idSchema } from "@/lib/validation/catalog";
import { enquiryUpdateSchema } from "@/lib/validation/team";
import { failed, invalid, notConnected, type ActionResult } from "./result";

/**
 * Enquiry inbox writes (admin and up). Role checked and input validated on the server.
 * NOT CONNECTED (Phase 3): nothing is stored yet. Phase 4 updates the enquiries
 * table and writes to the activity log.
 */

export async function updateEnquiry(input: unknown): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = enquiryUpdateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await enquiryExists(parsed.data.id))) return failed("That enquiry could not be found.");
  const { assigned_to } = parsed.data;
  if (assigned_to && !(await getEnquiryAssignees()).some((a) => a.id === assigned_to)) {
    return failed("That person cannot be put in charge of enquiries.");
  }
  return notConnected("Not saved");
}

export async function deleteEnquiry(id: unknown): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = idSchema.safeParse(id);
  if (!parsed.success || !(await enquiryExists(parsed.data))) return failed("That enquiry could not be found.");
  return notConnected("Not deleted");
}

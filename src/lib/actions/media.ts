"use server";

import { requireRole } from "@/lib/auth";
import { mediaUsage } from "@/lib/data/admin";
import { checkUploadFile, idSchema, mediaDetailsSchema } from "@/lib/validation/catalog";
import { failed, invalid, notConnected, type ActionResult } from "./result";

/**
 * Media library writes. Role checked and input validated on the server.
 * NOT CONNECTED (Phase 3): files are not stored yet. Phase 4 uploads to the
 * Supabase "media" bucket and adds a media row. SVG files must be cleaned of
 * scripts before they are stored (or SVG uploads limited to Owners).
 */

export async function uploadMedia(formData: FormData): Promise<ActionResult> {
  await requireRole("editor");
  const files = formData.getAll("files");
  if (files.length === 0) return failed("Please choose at least one picture.");
  if (files.length > 20) return failed("Please upload at most 20 pictures at a time.");
  for (const file of files) {
    const problem = checkUploadFile(file);
    if (problem) return failed(problem);
  }
  const folder = mediaDetailsSchema.shape.folder.safeParse(formData.get("folder") || "general");
  if (!folder.success) return failed("The folder name can only use small letters, numbers and dashes.");
  return notConnected(`${files.length} ${files.length === 1 ? "picture" : "pictures"} checked but not uploaded yet`);
}

export async function updateMedia(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const parsed = idSchema.safeParse((input as { id?: unknown })?.id);
  const values = mediaDetailsSchema.safeParse((input as { values?: unknown })?.values);
  if (!parsed.success) return failed("That picture could not be found.");
  if (!values.success) return invalid(values.error);
  return notConnected();
}

/** Replace the file but keep the same picture everywhere it is used. */
export async function replaceMedia(formData: FormData): Promise<ActionResult> {
  await requireRole("editor");
  if (!idSchema.safeParse(formData.get("id")).success) return failed("That picture could not be found.");
  const problem = checkUploadFile(formData.get("file"));
  if (problem) return failed(problem);
  return notConnected("Not replaced yet");
}

export async function deleteMedia(id: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return failed("That picture could not be found.");
  const usage = await mediaUsage(parsed.data);
  if (usage.length > 0) {
    return failed(`This picture is still used in ${usage.length} ${usage.length === 1 ? "place" : "places"}. Remove it there first.`);
  }
  return notConnected("Not deleted");
}

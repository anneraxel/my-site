"use server";

import { updateTag } from "next/cache";
import { imageSize } from "image-size";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { mediaUsage } from "@/lib/data/admin";
import { CACHE_TAGS } from "@/lib/data/cache-tags";
import { toImageData } from "@/lib/data/media";
import { createServerDb } from "@/lib/supabase/server";
import type { MediaRow } from "@/lib/types";
import { checkUploadFile, idSchema, MEDIA_MAX_BYTES, MEDIA_TYPES, mediaDetailsSchema } from "@/lib/validation/catalog";
import { failed, invalid, notConnected, type ActionResult } from "./result";

/**
 * Media library writes. Role checked and input validated on the server, and
 * the database and storage bucket check the role again (Row Level Security).
 *
 * SVG files can contain code, so only an Owner may upload them.
 * Still NOT CONNECTED: editing details, replacing and deleting (next step).
 */

/** "Customised Premium Box.jpg" -> "customised-premium-box" (safe for a web address). */
function safeBaseName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, "").normalize("NFKD").replace(/[^\w\s-]/g, "");
  return (
    base
      .toLowerCase()
      .replace(/[\s_]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "picture"
  );
}

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "image/avif": "avif",
};

/*
 * Uploading, in three steps (see src/components/admin/upload-pictures.ts):
 *   1. startUpload: checks the role and the file, and gives a one-time
 *      permission to store ONE file at ONE new address in the bucket.
 *   2. The browser sends the file straight to Supabase storage. (Large photos
 *      can't pass through the website's own server once it is on Vercel.)
 *   3. finishUpload: reads the stored file back, checks it really is a
 *      picture of an allowed type, measures it and adds it to the library.
 *      Anything that fails the check is deleted again.
 */

const MIME_BY_DETECTED_TYPE: Record<string, MediaRow["mime_type"]> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  heif: "image/avif", // image-size reports AVIF files as "heif"
};

const startSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  type: z.enum(MEDIA_TYPES, "That kind of file is not a supported picture (use JPG, PNG, WebP, GIF, SVG or AVIF)."),
  size: z.number().int().positive().max(MEDIA_MAX_BYTES, "The picture is larger than 10 MB. Please make it smaller first."),
  folder: mediaDetailsSchema.shape.folder,
});

export type StartUploadResult = { ok: true; path: string; token: string } | { ok: false; message: string };

export async function startUpload(input: unknown): Promise<StartUploadResult> {
  const session = await requireRole("editor");
  const parsed = startSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { fileName, type, folder } = parsed.data;
  if (type === "image/svg+xml" && session.role !== "owner") {
    return { ok: false, message: "Only the site owner can upload SVG files. Please use JPG, PNG or WebP instead." };
  }

  const unique = `${Date.now().toString(36)}${crypto.randomUUID().slice(0, 6)}`;
  const path = `${folder}/${unique}-${safeBaseName(fileName)}.${EXTENSIONS[type]}`;
  const db = await createServerDb(); // as the signed-in person: storage checks their role too
  const { data, error } = await db.storage.from("media").createSignedUploadUrl(path);
  if (error || !data) return { ok: false, message: `The upload could not start: ${error?.message ?? "unknown error"}` };
  return { ok: true, path: data.path, token: data.token };
}

const finishSchema = z.object({
  path: z.string().regex(/^[a-z0-9-]{1,40}\/[a-z0-9]+-[a-z0-9-]+\.(jpg|png|webp|gif|svg|avif)$/),
  fileName: z.string().trim().min(1).max(255),
});

export async function finishUpload(input: unknown): Promise<ActionResult> {
  const session = await requireRole("editor");
  const parsed = finishSchema.safeParse(input);
  if (!parsed.success) return failed("That upload could not be found.");
  const { path, fileName } = parsed.data;
  const db = await createServerDb();

  const discard = async (message: string) => {
    await db.storage.from("media").remove([path]);
    return failed(message);
  };

  const { data: blob, error: readError } = await db.storage.from("media").download(path);
  if (readError || !blob) return failed("The picture didn't arrive. Please try uploading it again.");
  if (blob.size === 0 || blob.size > MEDIA_MAX_BYTES) return discard(`"${fileName}" is larger than 10 MB. Please make it smaller first.`);

  // Don't trust the file name or the browser: look inside the file itself.
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let detected: ReturnType<typeof imageSize>;
  try {
    detected = imageSize(bytes);
  } catch {
    return discard(`"${fileName}" doesn't look like a picture file, so it was not added.`);
  }
  const mime = detected.type ? MIME_BY_DETECTED_TYPE[detected.type] : undefined;
  if (!mime || EXTENSIONS[mime] !== path.split(".").pop()) {
    return discard(`"${fileName}" isn't the kind of picture its name says. Please save it again as JPG, PNG or WebP.`);
  }
  if (mime === "image/svg+xml" && session.role !== "owner") {
    return discard("Only the site owner can upload SVG files. Please use JPG, PNG or WebP instead.");
  }

  const { data: row, error } = await db
    .from("media")
    .insert({
      storage_path: path,
      file_name: fileName,
      mime_type: mime,
      size_bytes: blob.size,
      width: detected.width || null,
      height: detected.height || null,
      // A starting description from the file name; it can be improved in the media library.
      alt_text: fileName.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim().slice(0, 300),
      folder: path.split("/")[0],
      uploaded_by: session.userId,
    })
    .select("*")
    .single();
  if (error || !row) return discard(`"${fileName}" could not be added to the media library: ${error?.message ?? "unknown error"}`);

  updateTag(CACHE_TAGS.media);
  return { ok: true, message: "Picture uploaded.", images: [toImageData(row as MediaRow)] };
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

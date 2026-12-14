"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ImageData } from "@/lib/data/media";
import { finishUpload, startUpload } from "@/lib/actions/media";
import { checkUploadFile } from "@/lib/validation/catalog";

/*
 * Uploads pictures from the browser straight to the Supabase "media" bucket,
 * using a one-time permission from the server for each file (see
 * src/lib/actions/media.ts). Uses only the publishable key, which is safe
 * in the browser.
 */

let storage: SupabaseClient | null = null;
function browserStorage(): SupabaseClient {
  storage ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return storage;
}

export interface UploadOutcome {
  ok: boolean;
  message: string;
  images: ImageData[];
}

/** Uploads one file after another; stops at the first problem and says which pictures already made it. */
export async function uploadPictures(
  files: File[],
  folder: string,
  onProgress?: (done: number, total: number) => void,
): Promise<UploadOutcome> {
  const images: ImageData[] = [];
  const stop = (problem: string): UploadOutcome => ({
    ok: false,
    images,
    message: images.length > 0 ? `${images.length} uploaded, then a problem: ${problem}` : problem,
  });

  for (const [i, file] of files.entries()) {
    onProgress?.(i, files.length);
    const problem = checkUploadFile(file);
    if (problem) return stop(problem);

    const start = await startUpload({ fileName: file.name, type: file.type, size: file.size, folder });
    if (!start.ok) return stop(start.message);

    const sent = await browserStorage()
      .storage.from("media")
      .uploadToSignedUrl(start.path, start.token, file, { contentType: file.type, cacheControl: "31536000" });
    if (sent.error) return stop(`"${file.name}" could not be uploaded: ${sent.error.message}`);

    const done = await finishUpload({ path: start.path, fileName: file.name });
    if (!done.ok) return stop(done.message);
    images.push(...(done.images ?? []));
  }

  onProgress?.(files.length, files.length);
  return {
    ok: true,
    images,
    message: `${images.length} ${images.length === 1 ? "picture" : "pictures"} uploaded.`,
  };
}

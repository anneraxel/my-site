import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { MediaRow } from "@/lib/types";
import { CACHE_TAGS } from "./cache-tags";
import { getPublicData } from "./source";

/** Public URL of a file in the media library (the Supabase "media" storage bucket). */
export function mediaUrl(storagePath: string): string {
  const encoded = storagePath.split("/").map(encodeURIComponent).join("/");
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${encoded}`;
}

/** What components need to show an image. */
export interface ImageData {
  id: string;
  src: string;
  alt: string;
  width: number | null;
  height: number | null;
  isSvg: boolean;
}

export function toImageData(row: MediaRow, altOverride?: string | null): ImageData {
  return {
    id: row.id,
    src: mediaUrl(row.storage_path),
    alt: altOverride || row.alt_text,
    width: row.width,
    height: row.height,
    isSvg: row.mime_type === "image/svg+xml",
  };
}

export async function getMediaById(id: string | null | undefined): Promise<ImageData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.media);
  if (!id) return null;
  const row = (await getPublicData()).media.find((m) => m.id === id);
  return row ? toImageData(row) : null;
}

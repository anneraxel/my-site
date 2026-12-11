/**
 * SAMPLE DATA — rows for public.media.
 * Files live in /public/media/<storage_path> until Phase 4, when they move
 * to the Supabase "media" storage bucket with the same paths.
 */
import type { MediaRow } from "@/lib/types";
import { sampleId, SAMPLE_TIME } from "./ids";

const svg = (
  n: number,
  storage_path: string,
  alt_text: string,
  width: number,
  height: number,
  folder = "general",
): MediaRow => ({
  id: sampleId("a1", n),
  storage_path,
  file_name: storage_path.split("/").pop() ?? storage_path,
  mime_type: "image/svg+xml",
  size_bytes: 4096,
  width,
  height,
  alt_text,
  folder,
  uploaded_by: null,
  created_at: SAMPLE_TIME,
  updated_at: SAMPLE_TIME,
});

export const sampleMedia: MediaRow[] = [
  svg(1, "brand/vmom-logo.svg", "VMOM logo", 1035, 625, "brand"),
];

export const SAMPLE_LOGO_ID = sampleId("a1", 1);

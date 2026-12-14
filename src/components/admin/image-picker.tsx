"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { ImageData } from "@/lib/data/media";
import { buttonClasses } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";
import { MEDIA_TYPES } from "@/lib/validation/catalog";
import { uploadPictures } from "./upload-pictures";

/*
 * Pictures uploaded while this admin page is open. Every chooser and editor
 * on the page adds them to its list right away, before the page reloads its
 * list from the server.
 */
let uploadedNow: ImageData[] = [];
const NONE: ImageData[] = [];
const listeners = new Set<() => void>();
/** Adds freshly uploaded pictures to every picture list on the page. */
export function rememberUploaded(images: ImageData[]) {
  uploadedNow = [...images, ...uploadedNow];
  listeners.forEach((l) => l());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The server's picture list plus anything uploaded since the page opened (newest first). */
export function useWithUploaded(images: ImageData[]): ImageData[] {
  const extra = useSyncExternalStore(subscribe, () => uploadedNow, () => NONE);
  return useMemo(() => {
    if (extra.length === 0) return images;
    const known = new Set(images.map((i) => i.id));
    return [...extra.filter((i) => !known.has(i.id)), ...images];
  }, [images, extra]);
}

/**
 * "Choose a picture" window: pick one from the media library, or upload a
 * new one from the computer (it is then chosen straight away).
 */
export function ImagePickerDialog({
  open,
  images,
  selectedIds,
  onPick,
  onClose,
  title = "Choose a picture",
  uploadFolder = "general",
}: {
  open: boolean;
  images: ImageData[];
  selectedIds: string[];
  onPick: (image: ImageData) => void;
  onClose: () => void;
  title?: string;
  /** Media library folder for pictures uploaded from this window. */
  uploadFolder?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [uploading, setUploading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const allImages = useWithUploaded(images);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setProblem(null);
    setUploading(true);
    try {
      const outcome = await uploadPictures([file], uploadFolder);
      if (outcome.images.length > 0) {
        rememberUploaded(outcome.images);
        router.refresh(); // the media library list updates too
      }
      if (!outcome.ok) setProblem(outcome.message);
      else onPick(outcome.images[0]);
    } catch {
      setProblem("The picture could not be uploaded. Please check your internet connection and try again.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? allImages.filter((i) => `${i.alt} ${i.src}`.toLowerCase().includes(q)) : allImages;
  }, [allImages, query]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="picker-title"
      className="m-auto h-[min(42rem,calc(100vh-2rem))] w-[min(56rem,calc(100vw-2rem))] rounded-[var(--radius-card)] border border-line bg-background p-0 text-foreground shadow-xl backdrop:bg-black/40"
    >
      <div className="flex h-full flex-col">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <h2 id="picker-title" className="font-heading text-lg font-bold">
            {title}
          </h2>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pictures"
            aria-label="Search pictures"
            className="ml-auto h-9 w-40 rounded-[var(--radius-control)] border border-line px-3 text-sm sm:w-56"
          />
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={uploading}
            aria-busy={uploading}
            className={buttonClasses("primary", "sm", "shrink-0")}
          >
            {uploading ? "Uploading…" : "Upload from computer"}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept={MEDIA_TYPES.join(",")}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => upload(e.target.files?.[0])}
          />
          <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-surface" aria-label="Close">
            <CloseIcon />
          </button>
        </div>
        <div aria-live="polite">
          {uploading && <p className="border-b border-line bg-primary-soft px-4 py-2 text-sm text-foreground">Uploading your picture…</p>}
          {problem && (
            <p role="alert" className="border-b border-line bg-red-50 px-4 py-2 text-sm text-red-800">
              {problem}
            </p>
          )}
        </div>
        <ul className="grid flex-1 auto-rows-min grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-4 lg:grid-cols-5">
          {shown.map((img) => {
            const chosen = selectedIds.includes(img.id);
            return (
              <li key={img.id}>
                <button
                  type="button"
                  onClick={() => onPick(img)}
                  disabled={chosen}
                  className="group block w-full rounded-[var(--radius-control)] border border-line p-1.5 text-left hover:border-primary disabled:cursor-default disabled:opacity-50"
                >
                  <span className="relative block aspect-square overflow-hidden rounded bg-surface">
                    <Image src={img.src} alt="" fill sizes="160px" unoptimized={img.isSvg} className="object-contain" />
                  </span>
                  <span className="mt-1 block truncate text-xs text-foreground">{img.alt || "No description"}</span>
                  {chosen && <span className="block text-xs font-bold text-primary">Already added</span>}
                </button>
              </li>
            );
          })}
          {shown.length === 0 && <li className="col-span-full py-10 text-center text-sm text-muted">No pictures match.</li>}
        </ul>
        <div className="flex items-center gap-3 border-t border-line p-3">
          <p className="text-xs text-muted">Upload: JPG, PNG, WebP, GIF or AVIF, up to 10 MB. About 2000 pixels wide is plenty.</p>
          <span className="flex-1" />
          <button type="button" className={buttonClasses("ghost", "sm")} onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}

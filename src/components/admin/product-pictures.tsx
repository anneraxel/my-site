"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type DragEvent } from "react";
import type { ImageData } from "@/lib/data/media";
import { MEDIA_TYPES } from "@/lib/validation/catalog";
import { ActionMessage } from "./action-message";
import { AdminIcon } from "./admin-icons";
import { ImagePickerDialog, rememberUploaded } from "./image-picker";
import { uploadPictures } from "./upload-pictures";

export interface ProductPicture {
  media_id: string;
  alt_text: string;
}

const isFileDrag = (e: DragEvent) => Array.from(e.dataTransfer.types).includes("Files");
const imageFiles = (list: FileList) => Array.from(list).filter((f) => (MEDIA_TYPES as readonly string[]).includes(f.type));

/**
 * The product's pictures. Add: drop files from the computer on the dashed box
 * (or click it), or choose from the media library. Replace: drop one file on
 * a picture, or click Replace. Order: drag a picture onto another place, or
 * use the arrows. The first picture is the main one.
 */
export function ProductPictures({
  pictures,
  imagesById,
  libraryImages,
  error,
  onChange,
}: {
  pictures: ProductPicture[];
  imagesById: Map<string, ImageData>;
  libraryImages: ImageData[];
  error?: string;
  onChange: (pictures: ProductPicture[]) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [replaceIndex, setReplaceIndex] = useState<number | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [zoneActive, setZoneActive] = useState(false);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  /** The picture being dragged to a new place (null while dragging files from the computer). */
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // A file dropped next to the drop areas would make the browser open it and lose unsaved work.
  useEffect(() => {
    const stop = (e: globalThis.DragEvent) => {
      if (e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files")) e.preventDefault();
    };
    window.addEventListener("dragover", stop);
    window.addEventListener("drop", stop);
    return () => {
      window.removeEventListener("dragover", stop);
      window.removeEventListener("drop", stop);
    };
  }, []);

  /** Uploads files; adds them at the end, or puts the first one in place of picture `at`. */
  const upload = async (files: File[], at: number | null) => {
    setProblem(null);
    if (files.length === 0) {
      setProblem("Please drop a picture file (JPG, PNG, WebP, GIF, SVG or AVIF).");
      return;
    }
    const list = at === null ? files : files.slice(0, 1);
    setBusy(true);
    setStatus(list.length === 1 ? `Uploading "${list[0].name}"…` : `Uploading 1 of ${list.length}…`);
    const outcome = await uploadPictures(list, "products", (done, total) => {
      if (total > 1 && done < total) setStatus(`Uploading ${done + 1} of ${total}…`);
    });
    setBusy(false);
    setStatus(null);
    if (outcome.images.length > 0) {
      rememberUploaded(outcome.images);
      const added = outcome.images.map((img) => ({ media_id: img.id, alt_text: "" }));
      if (at === null) onChange([...pictures, ...added.filter((a) => !pictures.some((p) => p.media_id === a.media_id))]);
      else onChange(pictures.map((p, j) => (j === at ? added[0] : p)));
    }
    if (!outcome.ok) setProblem(outcome.message);
  };

  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= pictures.length) return;
    const next = [...pictures];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  /* ---- drop on the dashed box: add ---- */
  const zoneProps = {
    onDragOver: (e: DragEvent) => {
      if (!isFileDrag(e) || busy) return;
      e.preventDefault();
      setZoneActive(true);
    },
    onDragLeave: () => setZoneActive(false),
    onDrop: (e: DragEvent) => {
      if (!isFileDrag(e) || busy) return;
      e.preventDefault();
      setZoneActive(false);
      void upload(imageFiles(e.dataTransfer.files), null);
    },
  };

  /* ---- drop on a picture: replace (file) or move (another picture) ---- */
  const cardProps = (i: number) => ({
    draggable: !busy,
    onDragStart: (e: DragEvent) => {
      setDragFrom(i);
      e.dataTransfer.effectAllowed = "move";
    },
    onDragEnd: () => {
      setDragFrom(null);
      setOverIndex(null);
    },
    onDragOver: (e: DragEvent) => {
      if (busy || (!isFileDrag(e) && dragFrom === null)) return;
      e.preventDefault();
      setOverIndex(i);
    },
    onDragLeave: () => setOverIndex((v) => (v === i ? null : v)),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setOverIndex(null);
      if (isFileDrag(e)) void upload(imageFiles(e.dataTransfer.files), i);
      else if (dragFrom !== null) move(dragFrom, i);
      setDragFrom(null);
    },
  });

  const replacing = overIndex !== null && dragFrom === null;

  return (
    <div className="space-y-3">
      {pictures.length > 0 && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-3">
          {pictures.map((pic, i) => {
            const media = imagesById.get(pic.media_id);
            const over = overIndex === i;
            return (
              <li
                key={pic.media_id}
                {...cardProps(i)}
                className={`relative cursor-move rounded-[var(--radius-control)] border bg-background p-2 transition-shadow ${
                  over ? "border-primary ring-2 ring-primary" : "border-line"
                } ${dragFrom === i ? "opacity-50" : ""}`}
              >
                <div className="relative aspect-square overflow-hidden rounded bg-surface">
                  {media && <Image src={media.src} alt="" fill sizes="170px" unoptimized={media.isSvg} className="pointer-events-none object-contain" />}
                  {i === 0 && (
                    <span className="absolute top-1 left-1 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-bold text-on-secondary">Main picture</span>
                  )}
                  {over && (
                    <span className="absolute inset-0 flex items-center justify-center bg-primary/70 p-2 text-center text-xs font-bold text-on-primary">
                      {replacing ? "Drop to replace this picture" : "Drop to move here"}
                    </span>
                  )}
                </div>
                <label className="mt-2 block text-[11px] font-bold text-foreground">
                  Description (for Google)
                  <input
                    value={pic.alt_text}
                    placeholder={media?.alt || "e.g. Navy polo shirt"}
                    onChange={(e) => onChange(pictures.map((x, j) => (j === i ? { ...x, alt_text: e.target.value } : x)))}
                    draggable={false}
                    onDragStart={(e) => e.preventDefault()}
                    className="mt-1 h-8 w-full cursor-text rounded-[var(--radius-control)] border border-line px-2 text-xs font-normal"
                  />
                </label>
                <div className="mt-2 flex items-center gap-0.5 text-xs">
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move picture ${i + 1} earlier`} className="rounded px-1.5 py-1 text-primary hover:bg-primary-soft disabled:text-line">
                    ←
                  </button>
                  <button type="button" onClick={() => move(i, i + 1)} disabled={i === pictures.length - 1} aria-label={`Move picture ${i + 1} later`} className="rounded px-1.5 py-1 text-primary hover:bg-primary-soft disabled:text-line">
                    →
                  </button>
                  <span className="ml-auto flex">
                    <button type="button" onClick={() => setReplaceIndex(i)} className="rounded px-1.5 py-1 font-bold text-primary hover:bg-primary-soft" title="Replace">
                      Replace<span className="sr-only"> picture {i + 1}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChange(pictures.filter((_, j) => j !== i))}
                      className="rounded px-1.5 py-1 text-red-700 hover:bg-red-50"
                      title="Remove"
                    >
                      <AdminIcon name="trash" size={14} />
                      <span className="sr-only">Remove picture {i + 1}</span>
                    </button>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Drop box: add pictures from the computer */}
      <div
        {...zoneProps}
        className={`flex flex-col items-center justify-center gap-2 rounded-[var(--radius-control)] border-2 border-dashed px-4 py-6 text-center transition-colors ${
          zoneActive ? "border-primary bg-primary-soft" : "border-line bg-surface"
        }`}
      >
        <AdminIcon name="image" size={28} className="text-primary" />
        <p className="text-sm font-bold text-foreground">{zoneActive ? "Drop to add these pictures" : "Drag pictures here from your computer"}</p>
        <p className="text-xs text-muted">JPG, PNG, WebP, GIF or AVIF, up to 10 MB each. To replace a picture, drop a file on it.</p>
        <div className="mt-1 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInput.current?.click()}
            className="inline-flex h-9 items-center rounded-[4px] bg-primary px-3 text-sm font-bold text-on-primary hover:bg-primary-strong disabled:opacity-60"
          >
            Upload from computer
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => setPickerOpen(true)}
            className="inline-flex h-9 items-center rounded-[4px] border border-line bg-background px-3 text-sm font-bold text-primary hover:border-primary disabled:opacity-60"
          >
            Choose from media library
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          multiple
          accept={MEDIA_TYPES.join(",")}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            if (e.target.files) void upload(imageFiles(e.target.files), null);
            e.target.value = "";
          }}
        />
      </div>

      <div aria-live="polite">
        {status && <p className="text-sm font-bold text-primary">{status}</p>}
        {problem && <ActionMessage tone="error">{problem}</ActionMessage>}
        {error && <p className="text-xs font-bold text-red-700">{error}</p>}
      </div>

      <ImagePickerDialog
        open={pickerOpen}
        images={libraryImages}
        uploadFolder="products"
        selectedIds={pictures.map((p) => p.media_id)}
        onPick={(img) => onChange([...pictures, { media_id: img.id, alt_text: "" }])}
        onClose={() => setPickerOpen(false)}
      />
      <ImagePickerDialog
        open={replaceIndex !== null}
        title={replaceIndex === 0 ? "Choose the new main picture" : `Choose the new picture ${(replaceIndex ?? 0) + 1}`}
        images={libraryImages}
        uploadFolder="products"
        selectedIds={pictures.map((p) => p.media_id)}
        onPick={(img) => {
          if (replaceIndex === null) return;
          // Same place in the order; the description is cleared because it described the old picture.
          onChange(pictures.map((x, j) => (j === replaceIndex ? { media_id: img.id, alt_text: "" } : x)));
          setReplaceIndex(null);
        }}
        onClose={() => setReplaceIndex(null)}
      />
    </div>
  );
}

"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ImageData } from "@/lib/data/media";
import { buttonClasses } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";

/**
 * "Choose from the media library" window. Uploading new pictures is part of
 * the Media library screen (step 3; real uploads from Phase 4).
 */
export function ImagePickerDialog({
  open,
  images,
  selectedIds,
  onPick,
  onClose,
  title = "Choose a picture",
}: {
  open: boolean;
  images: ImageData[];
  selectedIds: string[];
  onPick: (image: ImageData) => void;
  onClose: () => void;
  title?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? images.filter((i) => `${i.alt} ${i.src}`.toLowerCase().includes(q)) : images;
  }, [images, query]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="picker-title"
      className="m-auto h-[min(42rem,calc(100vh-2rem))] w-[min(56rem,calc(100vw-2rem))] rounded-[var(--radius-card)] border border-line bg-background p-0 text-foreground shadow-xl backdrop:bg-black/40"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-3 border-b border-line p-4">
          <h2 id="picker-title" className="font-heading text-lg font-bold">
            {title}
          </h2>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pictures"
            aria-label="Search pictures"
            className="ml-auto h-9 w-48 rounded-[var(--radius-control)] border border-line px-3 text-sm sm:w-64"
          />
          <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-surface" aria-label="Close">
            <CloseIcon />
          </button>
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
        <div className="border-t border-line p-3 text-right">
          <button type="button" className={buttonClasses("ghost", "sm")} onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}

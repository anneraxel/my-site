"use client";

import Image from "next/image";
import { useState } from "react";
import type { ImageData } from "@/lib/data/media";

/** Product pictures: one large picture with clickable thumbnails underneath. */
export function ProductGallery({ images, name }: { images: ImageData[]; name: string }) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];

  if (!current) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-[var(--radius-card)] bg-surface text-sm text-muted">
        No picture yet
      </div>
    );
  }

  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-[var(--radius-card)] border border-line bg-background">
        <Image
          key={current.id}
          src={current.src}
          alt={current.alt || name}
          fill
          priority
          sizes="(min-width: 1024px) 480px, 100vw"
          unoptimized={current.isSvg}
          className="object-contain"
        />
      </div>

      {images.length > 1 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="More pictures">
          {images.map((img, i) => (
            <li key={img.id}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Show picture ${i + 1} of ${images.length}`}
                aria-pressed={i === active}
                className={`relative block size-16 overflow-hidden rounded-[var(--radius-control)] border-2 bg-background transition-colors sm:size-20 ${
                  i === active ? "border-primary" : "border-line hover:border-primary/50"
                }`}
              >
                <Image src={img.src} alt="" fill sizes="80px" unoptimized={img.isSvg} className="object-contain" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

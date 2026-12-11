import Image from "next/image";
import Link from "next/link";
import type { z } from "zod";
import type { categoryGridProps } from "@/lib/validation/blocks";
import { getCategorySummaries } from "@/lib/data/catalog";
import { SectionCard } from "@/components/ui/section-card";

/**
 * category_grid section.
 * "circles": a sideways-scrolling row of round pictures with names and counts.
 * "tiles": a wrapping grid of square tiles.
 */
export async function CategoryGridSection({ props }: { props: z.infer<typeof categoryGridProps> }) {
  const categories = await getCategorySummaries(props.category_ids);
  if (categories.length === 0) return null;
  const circles = props.style === "circles";

  return (
    <SectionCard aria-label={props.heading || "Shop by category"}>
      {props.heading && <h2 className="mb-4 font-heading text-xl font-bold">{props.heading}</h2>}
      <ul
        className={
          circles
            ? "scroll-row -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-3"
            : "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
        }
      >
        {categories.map((cat) => (
          <li key={cat.id} className={circles ? "w-28 shrink-0 snap-start" : undefined}>
            <Link href={cat.href} className="group flex flex-col items-center gap-2 rounded-[var(--radius-control)] p-2 text-center">
              <span
                className={`relative block overflow-hidden bg-surface ring-2 ring-line transition group-hover:ring-primary ${
                  circles ? "size-20 rounded-full" : "aspect-square w-full rounded-[var(--radius-card)]"
                }`}
              >
                {cat.image && (
                  <Image
                    src={cat.image.src}
                    alt=""
                    fill
                    sizes={circles ? "80px" : "(min-width: 1024px) 220px, 45vw"}
                    unoptimized={cat.image.isSvg}
                    className="object-cover"
                  />
                )}
              </span>
              <span className="line-clamp-2 text-sm leading-tight text-foreground group-hover:text-primary">
                {cat.name}
              </span>
              {props.show_counts && cat.productCount > 0 && (
                <span className="text-sm font-bold text-primary">({cat.productCount})</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

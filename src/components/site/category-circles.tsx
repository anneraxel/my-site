import Image from "next/image";
import Link from "next/link";
import type { CategorySummary } from "@/lib/data/catalog";
import { NavIcon } from "@/components/ui/icons";

/**
 * Categories as round pictures with names and product counts.
 * "circles" scrolls sideways; "tiles" wraps into a grid of squares.
 */
export function CategoryCircles({
  categories,
  style = "circles",
  showCounts = true,
}: {
  categories: CategorySummary[];
  style?: "circles" | "tiles";
  showCounts?: boolean;
}) {
  const circles = style === "circles";
  return (
    <ul
      className={
        circles
          ? "scroll-row -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-3"
          : "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
      }
    >
      {categories.map((cat) => (
        <li key={cat.id} className={circles ? "w-28 shrink-0 snap-start" : undefined}>
          <Link
            href={cat.href}
            className="group flex flex-col items-center gap-2 rounded-[var(--radius-control)] p-2 text-center"
          >
            <span
              className={`relative block overflow-hidden bg-surface ring-2 ring-line transition group-hover:ring-primary ${
                circles ? "size-20 rounded-full" : "aspect-square w-full rounded-[var(--radius-card)]"
              }`}
            >
              {cat.image ? (
                <Image
                  src={cat.image.src}
                  alt=""
                  fill
                  sizes={circles ? "80px" : "(min-width: 1024px) 220px, 45vw"}
                  unoptimized={cat.image.isSvg}
                  className="object-cover"
                />
              ) : (
                // No picture chosen yet: show a neutral icon instead of an empty circle.
                <span className="flex h-full w-full items-center justify-center text-muted">
                  <NavIcon icon="image" size={circles ? 26 : 40} />
                </span>
              )}
            </span>
            <span className="line-clamp-2 text-sm leading-tight text-foreground group-hover:text-primary">
              {cat.name}
            </span>
            {showCounts && cat.productCount > 0 && (
              <span className="text-sm font-bold text-primary">({cat.productCount})</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

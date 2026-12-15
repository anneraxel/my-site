import Link from "next/link";
import type { ProductCardData } from "@/lib/data/products";
import { SectionCard } from "@/components/ui/section-card";
import { ArrowRightIcon } from "@/components/ui/icons";
import { ProductCard } from "./product-card";

/**
 * Which cards show at each screen size, so the row is always one full line
 * (phones 2, tablets 3, laptops 4, wide screens 5). Extra cards are hidden.
 */
const ONE_ROW = ["", "", "hidden sm:block", "hidden lg:block", "hidden xl:block"];

/**
 * A white panel with a centred heading and product count, a "See more" link on
 * the right and one row of product cards. Used on the homepage (product_row
 * section) and on main category pages (one row per subcategory).
 */
export function ProductRow({
  heading,
  count,
  seeMore,
  products,
  currency,
  oneRow = false,
}: {
  heading: string;
  /** Shown in brackets after the heading, e.g. (35). */
  count?: number;
  seeMore?: { href: string; label: string } | null;
  products: ProductCardData[];
  currency: string;
  /** Show at most one line of cards (up to 5) instead of every product given. */
  oneRow?: boolean;
}) {
  const shown = oneRow ? products.slice(0, ONE_ROW.length) : products;
  return (
    <SectionCard>
      <div className="mb-5 flex items-center justify-between gap-4 sm:relative sm:justify-center">
        <h2 className="font-heading text-xl font-bold text-foreground sm:px-28 sm:text-center sm:text-2xl">
          {heading}
          {count !== undefined && <span className="ml-2 font-bold text-primary">({count})</span>}
        </h2>
        {seeMore && (
          <Link
            href={seeMore.href}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-primary hover:underline sm:absolute sm:right-0"
          >
            {seeMore.label}
            <ArrowRightIcon size={14} />
            <span className="sr-only"> {heading}</span>
          </Link>
        )}
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
        {shown.map((product, i) => (
          <li key={product.id} className={oneRow ? ONE_ROW[i] : ""}>
            <ProductCard product={product} currency={currency} />
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

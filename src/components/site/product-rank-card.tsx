import Image from "next/image";
import Link from "next/link";
import type { ProductCardData } from "@/lib/data/products";
import { formatPrice } from "@/lib/format";

/**
 * Wide product card for "ranked" collections (e.g. Best Sellers):
 * rank number, picture, "Best Seller #1" label, price, name and spec tags.
 */
export function ProductRankCard({
  product,
  rank,
  currency,
}: {
  product: ProductCardData;
  rank: number;
  currency: string;
}) {
  const label = product.badge ? `${product.badge} #${rank}` : `#${rank}`;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex h-full items-center gap-3 rounded-[var(--radius-card)] border border-line bg-background p-4 shadow-sm shadow-black/5 transition-shadow hover:shadow-lg sm:gap-4 sm:p-5"
    >
      <span className="w-6 shrink-0 text-center text-base font-bold text-foreground tabular-nums" aria-hidden="true">
        {rank}
      </span>

      <span className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-[var(--radius-control)] bg-surface sm:w-36">
        {product.cover && (
          <Image
            src={product.cover.src}
            alt={product.cover.alt}
            fill
            sizes="144px"
            unoptimized={product.cover.isSvg}
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}
        {product.cover && product.hoverImage && (
          // Second picture fades in over the first while the mouse is on the card.
          <Image
            src={product.hoverImage.src}
            alt=""
            fill
            sizes="144px"
            unoptimized={product.hoverImage.isSvg}
            className="object-cover opacity-0 transition-all duration-300 group-hover:scale-105 group-hover:opacity-100"
          />
        )}
      </span>

      <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        <span className="rounded-md bg-secondary px-2 py-1 text-xs font-bold text-on-secondary">
          <span className="sr-only">Rank </span>
          {label}
        </span>
        <span className="text-xs text-muted">
          {product.price_from != null ? (
            <>
              From <span className="text-base font-bold text-primary">{formatPrice(product.price_from, currency)}</span>{" "}
              {product.price_suffix}
            </>
          ) : (
            <span className="text-sm font-bold text-primary">Request a quote</span>
          )}
        </span>
        <span className="line-clamp-2 text-sm font-bold text-foreground group-hover:text-primary">{product.name}</span>
        {product.highlights.length > 0 && (
          <span className="flex flex-wrap gap-1.5">
            {product.highlights.map((h) => (
              <span key={h} className="rounded border border-line bg-surface px-1.5 py-0.5 text-xs text-muted">
                {h}
              </span>
            ))}
          </span>
        )}
      </span>
    </Link>
  );
}

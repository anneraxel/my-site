import Image from "next/image";
import Link from "next/link";
import type { ProductCardData } from "@/lib/data/products";
import { formatPrice } from "@/lib/format";

/** Product tile: picture, badge, name, short specs and "From $X /pc" price. */
export function ProductCard({ product, currency }: { product: ProductCardData; currency: string }) {
  // "Best Seller" badges are yellow; any other badge (New, Custom-Made …) is white.
  const isBestSeller = product.badge?.toLowerCase().startsWith("best seller") ?? false;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex h-full flex-col rounded-[var(--radius-card)] bg-surface p-2 transition-shadow hover:shadow-lg hover:shadow-black/10"
    >
      <div className="relative aspect-square overflow-hidden rounded-[var(--radius-control)] bg-background">
        {product.cover ? (
          <Image
            src={product.cover.src}
            alt={product.cover.alt}
            fill
            sizes="(min-width: 1280px) 200px, (min-width: 768px) 30vw, 50vw"
            unoptimized={product.cover.isSvg}
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted">No picture yet</div>
        )}
        {product.cover && product.hoverImage && (
          // Second picture fades in over the first while the mouse is on the card.
          <Image
            src={product.hoverImage.src}
            alt=""
            fill
            sizes="(min-width: 1280px) 200px, (min-width: 768px) 30vw, 50vw"
            unoptimized={product.hoverImage.isSvg}
            className="object-cover opacity-0 transition-all duration-300 group-hover:scale-105 group-hover:opacity-100"
          />
        )}
        {product.badge && (
          <span
            className={`absolute top-2 left-2 rounded-md px-2 py-1 text-xs font-bold ${
              isBestSeller ? "bg-secondary text-on-secondary" : "bg-background text-primary shadow-sm"
            }`}
          >
            {!isBestSeller && <span className="mr-1 inline-block size-1.5 rounded-full bg-primary align-middle" />}
            {product.badge}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-1.5 pt-3 pb-1.5">
        <h3 className="line-clamp-2 text-sm font-bold text-foreground group-hover:text-primary">{product.name}</h3>
        {product.short_description && (
          <p className="mt-1.5 line-clamp-2 text-xs text-muted">{product.short_description}</p>
        )}
        <p className="mt-auto pt-3 text-xs text-muted">
          {product.price_from != null ? (
            <>
              From{" "}
              <span className="text-lg font-bold text-primary">{formatPrice(product.price_from, currency)}</span>
              {product.price_suffix}
            </>
          ) : (
            <span className="text-sm font-bold text-primary">Request a quote</span>
          )}
        </p>
      </div>
    </Link>
  );
}

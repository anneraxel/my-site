import type { ProductCardData } from "@/lib/data/products";
import { SectionCard } from "@/components/ui/section-card";
import { ButtonLink } from "@/components/ui/button";
import { ProductCard } from "./product-card";
import { ProductRankCard } from "./product-rank-card";

/** Products as a card grid, or as a numbered two-column list ("ranked"). */
export function ProductList({
  products,
  currency,
  layout = "grid",
  rankOffset = 0,
  emptyTitle = "No products here yet",
  emptyText = "We're adding products all the time. Tell us what you need and we'll find it for you.",
}: {
  products: ProductCardData[];
  currency: string;
  layout?: "grid" | "ranked";
  rankOffset?: number;
  emptyTitle?: string;
  emptyText?: string;
}) {
  if (products.length === 0) {
    return (
      <SectionCard className="py-12 text-center">
        <p className="font-heading text-lg font-bold">{emptyTitle}</p>
        <p className="mt-2 text-sm text-muted">{emptyText}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/products">Browse all products</ButtonLink>
          <ButtonLink href="/contact" variant="outline">
            Contact us
          </ButtonLink>
        </div>
      </SectionCard>
    );
  }

  if (layout === "ranked") {
    return (
      <ol className="grid gap-4 xl:grid-cols-2">
        {products.map((product, i) => (
          <li key={product.id}>
            <ProductRankCard product={product} rank={rankOffset + i + 1} currency={currency} />
          </li>
        ))}
      </ol>
    );
  }

  return (
    <SectionCard>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} currency={currency} />
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

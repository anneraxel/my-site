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
}: {
  products: ProductCardData[];
  currency: string;
  layout?: "grid" | "ranked";
  rankOffset?: number;
}) {
  if (products.length === 0) {
    return (
      <SectionCard className="py-12 text-center">
        <p className="font-heading text-lg font-bold">No products here yet</p>
        <p className="mt-2 text-sm text-muted">
          We&apos;re adding products all the time. Tell us what you need and we&apos;ll find it for you.
        </p>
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

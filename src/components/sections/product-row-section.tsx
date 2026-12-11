import Link from "next/link";
import type { z } from "zod";
import type { productRowProps } from "@/lib/validation/blocks";
import { searchProducts } from "@/lib/data/products";
import { getCollectionLink } from "@/lib/data/catalog";
import { getSiteSettings } from "@/lib/data/settings";
import { SectionCard } from "@/components/ui/section-card";
import { ArrowRightIcon } from "@/components/ui/icons";
import { ProductCard } from "@/components/site/product-card";

/**
 * product_row section: a heading with product count, a "See more" link
 * and a grid of product cards from a collection, a category or a hand-picked list.
 */
export async function ProductRowSection({ props }: { props: z.infer<typeof productRowProps> }) {
  const source =
    props.source === "tag" && props.tag_id
      ? await getCollectionLink("tag", props.tag_id)
      : props.source === "category" && props.category_id
        ? await getCollectionLink("category", props.category_id)
        : null;

  if (props.source !== "manual" && !source) return null; // collection/category hidden or deleted

  const [{ items, total }, settings] = await Promise.all([
    searchProducts({
      tagSlug: props.source === "tag" ? source?.slug : null,
      categorySlug: props.source === "category" ? source?.slug : null,
      productIds: props.source === "manual" ? props.product_ids : null,
      sort: props.sort,
      limit: props.limit,
    }),
    getSiteSettings(),
  ]);
  if (items.length === 0) return null;

  const heading = props.heading || source?.name || "";

  return (
    <SectionCard>
      <div className="mb-5 flex items-center justify-between gap-4 sm:justify-center sm:relative">
        <h2 className="font-heading text-xl font-black text-foreground sm:text-2xl">
          {heading}
          {props.show_count && <span className="ml-2 font-bold text-primary">({total})</span>}
        </h2>
        {source && props.see_more_label && (
          <Link
            href={source.href}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-primary hover:underline sm:absolute sm:right-0"
          >
            {props.see_more_label}
            <ArrowRightIcon size={14} />
          </Link>
        )}
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5">
        {items.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} currency={settings.currency} />
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

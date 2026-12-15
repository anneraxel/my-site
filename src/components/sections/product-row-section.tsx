import type { z } from "zod";
import type { productRowProps } from "@/lib/validation/blocks";
import { searchProducts } from "@/lib/data/products";
import { getCollectionLink } from "@/lib/data/catalog";
import { getSiteSettings } from "@/lib/data/settings";
import { ProductRow } from "@/components/site/product-row";

/**
 * product_row section: a heading with product count, a "See more" link
 * and one line of product cards (2 on phones up to 5 on wide screens) from a
 * collection, a category or a hand-picked list.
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
    <ProductRow
      heading={heading}
      count={props.show_count ? total : undefined}
      seeMore={source && props.see_more_label ? { href: source.href, label: props.see_more_label } : null}
      products={items}
      currency={settings.currency}
      oneRow
    />
  );
}

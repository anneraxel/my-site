import type { z } from "zod";
import type { categoryRowsProps } from "@/lib/validation/blocks";
import { getCategoriesForRows } from "@/lib/data/catalog";
import { ProductRowSection } from "./product-row-section";

/**
 * category_rows section: a product row for every category, in menu order.
 * Categories without products are skipped automatically, so new categories
 * appear here as soon as they have a published product.
 */
export async function CategoryRowsSection({ props }: { props: z.infer<typeof categoryRowsProps> }) {
  const categories = await getCategoriesForRows(props.level);
  return (
    <>
      {categories.map((category) => (
        <ProductRowSection
          key={category.id}
          props={{
            heading: "",
            source: "category",
            category_id: category.id,
            tag_id: null,
            product_ids: [],
            sort: "featured",
            limit: props.limit,
            show_count: props.show_count,
            see_more_label: props.see_more_label,
          }}
        />
      ))}
    </>
  );
}

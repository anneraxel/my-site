import type { z } from "zod";
import type { categoryGridProps } from "@/lib/validation/blocks";
import { getCategorySummaries } from "@/lib/data/catalog";
import { SectionCard } from "@/components/ui/section-card";
import { CategoryCircles } from "@/components/site/category-circles";

/** category_grid section: chosen categories as round pictures or square tiles. */
export async function CategoryGridSection({ props }: { props: z.infer<typeof categoryGridProps> }) {
  const categories = await getCategorySummaries(props.category_ids);
  if (categories.length === 0) return null;

  return (
    <SectionCard aria-label={props.heading || "Shop by category"}>
      {props.heading && <h2 className="mb-4 font-heading text-xl font-bold">{props.heading}</h2>}
      <CategoryCircles categories={categories} style={props.style} showCounts={props.show_counts} />
    </SectionCard>
  );
}

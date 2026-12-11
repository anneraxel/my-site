import type { ParsedBlock } from "@/lib/validation/blocks";
import { RichTextSection } from "./rich-text-section";
import { CategoryGridSection } from "./category-grid-section";
import { ProductRowSection } from "./product-row-section";
import { CategoryRowsSection } from "./category-rows-section";
import { TestimonialsSection } from "./testimonials-section";
import { ProcessStepsSection } from "./process-steps-section";
import { CtaBannerSection } from "./cta-banner-section";
import { ContactFormSection } from "./contact-form-section";

/** Draws a page's sections in order. Section types not built yet are skipped. */
export function RenderBlocks({ blocks }: { blocks: ParsedBlock[] }) {
  return (
    <>
      {blocks.map((block, index) => {
        switch (block.type) {
          case "rich_text":
            return <RichTextSection key={block.id} props={block.props} isFirst={index === 0} />;
          case "category_grid":
            return <CategoryGridSection key={block.id} props={block.props} />;
          case "product_row":
            return <ProductRowSection key={block.id} props={block.props} />;
          case "category_rows":
            return <CategoryRowsSection key={block.id} props={block.props} />;
          case "testimonials":
            return <TestimonialsSection key={block.id} props={block.props} />;
          case "process_steps":
            return <ProcessStepsSection key={block.id} props={block.props} />;
          case "cta_banner":
            return <CtaBannerSection key={block.id} props={block.props} />;
          case "contact_form":
            return <ContactFormSection key={block.id} props={block.props} />;
        }
      })}
    </>
  );
}

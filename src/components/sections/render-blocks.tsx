import type { ParsedBlock } from "@/lib/validation/blocks";
import { HeroSliderSection } from "./hero-slider-section";
import { RichTextSection } from "./rich-text-section";
import { CategoryGridSection } from "./category-grid-section";
import { ProductRowSection } from "./product-row-section";
import { CategoryRowsSection } from "./category-rows-section";
import { TestimonialsSection } from "./testimonials-section";
import { ProcessStepsSection } from "./process-steps-section";
import { CtaBannerSection } from "./cta-banner-section";
import { ContactFormSection } from "./contact-form-section";
import { FeaturesSection } from "./features-section";
import { FaqSection } from "./faq-section";
import { ImageTextSection } from "./image-text-section";
import { EnquiryFormSection } from "./enquiry-form-section";

/** Draws a page's sections in order. Unknown section types are skipped. */
export function RenderBlocks({
  blocks,
  fullWidth = false,
  titleTaken = false,
}: {
  blocks: ParsedBlock[];
  /** Sections are drawn edge to edge at the top of the page (homepage banner). */
  fullWidth?: boolean;
  /** Another part of the page already has the main heading (h1). */
  titleTaken?: boolean;
}) {
  // The first text section gets the page's main heading (h1), even if a banner comes before it.
  const titleIndex = titleTaken ? -1 : blocks.findIndex((b) => b.type === "rich_text");
  return (
    <>
      {blocks.map((block, index) => {
        switch (block.type) {
          case "hero_slider":
            return <HeroSliderSection key={block.id} props={block.props} isFirst={index === 0 && !titleTaken} fullWidth={fullWidth} />;
          case "rich_text":
            return <RichTextSection key={block.id} props={block.props} isFirst={index === titleIndex} />;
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
          case "features":
            return <FeaturesSection key={block.id} props={block.props} />;
          case "faq":
            return <FaqSection key={block.id} props={block.props} />;
          case "image_text":
            return <ImageTextSection key={block.id} props={block.props} />;
          case "enquiry_form":
            return <EnquiryFormSection key={block.id} props={block.props} />;
        }
      })}
    </>
  );
}

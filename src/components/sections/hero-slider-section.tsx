import type { z } from "zod";
import type { heroSliderProps } from "@/lib/validation/blocks";
import { getMediaById } from "@/lib/data/media";
import { Container } from "@/components/ui/container";
import { HeroSlider, type HeroSlide } from "@/components/site/hero-slider";
import { HeroSplit, type HeroSplitSlide } from "@/components/site/hero-split";

/**
 * hero_slider section. "banner": full pictures. "split": words on the left,
 * rotating pictures on the right, on a tinted band.
 * fullWidth = drawn at the very top of the page, edge to edge (homepage).
 */
export async function HeroSliderSection({
  props,
  isFirst,
  fullWidth = false,
}: {
  props: z.infer<typeof heroSliderProps>;
  isFirst: boolean;
  fullWidth?: boolean;
}) {
  const resolved = (
    await Promise.all(
      props.slides.map(async (slide) => {
        const [image, mobileImage] = await Promise.all([
          getMediaById(slide.image_id),
          getMediaById(slide.mobile_image_id),
        ]);
        return image ? { slide, image: { ...image, alt: slide.alt || image.alt }, mobileImage } : null;
      }),
    )
  ).filter((s) => s !== null); // pictures that were deleted are skipped

  if (props.layout === "split") {
    if (!props.heading && resolved.length === 0) return null;
    const slides: HeroSplitSlide[] = resolved.map(({ slide, image }) => ({
      image,
      caption: slide.headline,
      captionText: slide.text,
      link: slide.link,
    }));
    const hero = (
      <HeroSplit
        isPageTitle={isFirst}
        autoplaySeconds={props.autoplay_seconds}
        slides={slides}
        content={{
          heading: props.heading,
          headingHighlight: props.heading_highlight,
          lead: props.lead,
          text: props.text,
          buttonLabel: props.button_label,
          buttonLink: props.button_link,
          note: props.note,
          badges: props.badges,
          rating: props.rating,
        }}
      />
    );
    return fullWidth ? (
      <section aria-label="Welcome" className="border-b border-line bg-primary-soft">
        <Container>{hero}</Container>
      </section>
    ) : (
      <section aria-label="Welcome" className="rounded-[var(--radius-card)] bg-primary-soft px-5 sm:px-8">
        {hero}
      </section>
    );
  }

  const slides: HeroSlide[] = resolved.map(({ slide, image, mobileImage }) => ({
    image,
    mobileImage,
    headline: slide.headline,
    text: slide.text,
    buttonLabel: slide.button_label,
    link: slide.link,
  }));
  if (slides.length === 0) return null;
  const slider = <HeroSlider slides={slides} autoplaySeconds={props.autoplay_seconds} priority={isFirst} />;
  return fullWidth ? <Container className="pt-6 lg:pt-8">{slider}</Container> : slider;
}

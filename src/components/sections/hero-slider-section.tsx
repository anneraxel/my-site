import type { z } from "zod";
import type { heroSliderProps } from "@/lib/validation/blocks";
import { getMediaById } from "@/lib/data/media";
import { HeroSlider, type HeroSlide } from "@/components/site/hero-slider";

/** hero_slider section: banner picture(s) from the media library. */
export async function HeroSliderSection({ props, isFirst }: { props: z.infer<typeof heroSliderProps>; isFirst: boolean }) {
  const slides = (
    await Promise.all(
      props.slides.map(async (slide): Promise<HeroSlide | null> => {
        const [image, mobileImage] = await Promise.all([
          getMediaById(slide.image_id),
          getMediaById(slide.mobile_image_id),
        ]);
        if (!image) return null; // picture deleted: skip the slide
        return {
          image: { ...image, alt: slide.alt || image.alt },
          mobileImage,
          headline: slide.headline,
          text: slide.text,
          buttonLabel: slide.button_label,
          link: slide.link,
        };
      }),
    )
  ).filter((s): s is HeroSlide => s !== null);

  if (slides.length === 0) return null;
  return <HeroSlider slides={slides} autoplaySeconds={props.autoplay_seconds} priority={isFirst} />;
}

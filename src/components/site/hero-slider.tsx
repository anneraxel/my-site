"use client";

import Image from "next/image";
import Link from "next/link";
import type { ImageData } from "@/lib/data/media";
import { buttonClasses } from "@/components/ui/button";
import { ChevronRightIcon } from "@/components/ui/icons";
import { useAutoRotate } from "./use-auto-rotate";
import { RotatePauseButton } from "./rotate-pause-button";

export interface HeroSlide {
  image: ImageData;
  mobileImage: ImageData | null;
  headline: string;
  text: string;
  buttonLabel: string;
  link: string;
}

/**
 * Banner slider. A single slide is a still banner. With several slides it
 * changes by itself every few seconds; visitors can pause it with the
 * button beside the dots.
 */
export function HeroSlider({
  slides,
  autoplaySeconds,
  priority,
}: {
  slides: HeroSlide[];
  autoplaySeconds: number;
  priority: boolean;
}) {
  const { current, go, rotates, paused, togglePause } = useAutoRotate(slides.length, autoplaySeconds);
  const many = slides.length > 1;

  return (
    <section
      aria-roledescription={many ? "carousel" : undefined}
      aria-label="Featured"
      className="relative grid overflow-hidden rounded-[var(--radius-card)] bg-primary-soft"
    >
      {/* All slides share one spot, so the banner keeps the height of the
          tallest picture instead of jumping when the slide changes. */}
      {slides.map((slide, i) => (
        <div
          key={`${slide.image.id}-${i}`}
          aria-roledescription={many ? "slide" : undefined}
          aria-label={many ? `${i + 1} of ${slides.length}` : undefined}
          aria-hidden={i !== current}
          inert={i !== current}
          className={`flex items-center [grid-area:1/1] *:w-full ${i === current ? "" : "invisible"}`}
        >
          <SlideContent slide={slide} priority={priority && i === 0} />
        </div>
      ))}

      {many && (
        <>
          <button
            type="button"
            onClick={() => go(current - 1)}
            aria-label="Previous banner"
            className="absolute top-1/2 left-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-primary shadow hover:bg-background"
          >
            <ChevronRightIcon size={18} className="rotate-180" />
          </button>
          <button
            type="button"
            onClick={() => go(current + 1)}
            aria-label="Next banner"
            className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-primary shadow hover:bg-background"
          >
            <ChevronRightIcon size={18} />
          </button>
          <div className="absolute inset-x-0 bottom-1 flex items-center justify-center gap-2">
            {rotates && <RotatePauseButton paused={paused} onClick={togglePause} className="bg-background/80" />}
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show banner ${i + 1}`}
                aria-current={i === current}
                className={`h-2 rounded-full transition-all ${i === current ? "w-6 bg-primary" : "w-2 bg-primary/40"}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function SlideContent({ slide, priority }: { slide: HeroSlide; priority: boolean }) {
  const picture = (
    <>
      <Picture image={slide.image} priority={priority} className={slide.mobileImage ? "hidden sm:block" : "block"} />
      {slide.mobileImage && (
        <Picture image={{ ...slide.mobileImage, alt: slide.image.alt }} priority={priority} className="block sm:hidden" />
      )}
    </>
  );
  const hasWords = slide.headline || slide.text;

  if (!hasWords) {
    // The picture carries its own words: the whole banner is the link.
    return slide.link ? (
      <Link href={slide.link} className="block focus-visible:outline-offset-[-4px]">
        {picture}
      </Link>
    ) : (
      picture
    );
  }

  return (
    <div className="relative">
      {picture}
      <div className="absolute inset-0 flex items-center bg-gradient-to-r from-background/90 via-background/60 to-transparent p-5 sm:p-10">
        <div className="max-w-md">
          {slide.headline && (
            <p className="font-heading text-xl font-bold text-primary sm:text-3xl">{slide.headline}</p>
          )}
          {slide.text && <p className="mt-2 text-sm text-foreground sm:text-base">{slide.text}</p>}
          {slide.link && slide.buttonLabel && (
            <Link href={slide.link} className={buttonClasses("primary", "md", "mt-4")}>
              {slide.buttonLabel}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function Picture({ image, priority, className }: { image: ImageData; priority: boolean; className: string }) {
  return (
    <Image
      src={image.src}
      alt={image.alt}
      width={image.width ?? 1920}
      height={image.height ?? 560}
      priority={priority}
      sizes="(min-width: 1280px) 1216px, 100vw"
      unoptimized={image.isSvg}
      className={`h-auto w-full ${className}`}
    />
  );
}

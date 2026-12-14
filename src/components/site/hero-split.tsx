"use client";

import Image from "next/image";
import Link from "next/link";
import type { ImageData } from "@/lib/data/media";
import { buttonClasses } from "@/components/ui/button";
import { ArrowRightIcon, NavIcon } from "@/components/ui/icons";
import { StarRating } from "@/components/ui/star-rating";
import { useAutoRotate } from "./use-auto-rotate";
import { RotatePauseButton } from "./rotate-pause-button";

export interface HeroSplitSlide {
  image: ImageData;
  caption: string;
  captionText: string;
  link: string;
}

export interface HeroSplitContent {
  heading: string;
  headingHighlight: string;
  lead: string;
  text: string;
  buttonLabel: string;
  buttonLink: string;
  note: string;
  badges: { icon: string; label: string }[];
  rating: { value: number; label: string; link: string };
}

/** Puts a yellow underline under the highlighted part of the heading. */
function HighlightedHeading({ heading, highlight }: { heading: string; highlight: string }) {
  const at = highlight ? heading.indexOf(highlight) : -1;
  if (at === -1) return <>{heading}</>;
  return (
    <>
      {heading.slice(0, at)}
      <span className="underline decoration-secondary decoration-[0.12em] underline-offset-[0.12em] [text-decoration-skip-ink:none]">
        {highlight}
      </span>
      {heading.slice(at + highlight.length)}
    </>
  );
}

/**
 * Homepage hero: heading, description, button and badges on the left;
 * rotating product pictures with a caption on the right.
 */
export function HeroSplit({
  content,
  slides,
  autoplaySeconds,
  isPageTitle,
}: {
  content: HeroSplitContent;
  slides: HeroSplitSlide[];
  autoplaySeconds: number;
  isPageTitle: boolean;
}) {
  const { current, go, rotates, paused, togglePause } = useAutoRotate(slides.length, autoplaySeconds);
  const Heading = isPageTitle ? "h1" : "h2";
  const active = slides[current];
  const external = (href: string) => !href.startsWith("/");

  return (
    <div className="grid items-center gap-8 py-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12 lg:py-12">
      {/* Words */}
      <div>
        <Heading className="font-heading text-4xl leading-tight font-bold text-foreground sm:text-5xl">
          <HighlightedHeading heading={content.heading} highlight={content.headingHighlight} />
        </Heading>
        {(content.lead || content.text) && (
          <p className="mt-5 text-lg leading-relaxed text-muted">
            {content.lead && (
              <strong className="font-bold text-foreground underline decoration-primary decoration-2 underline-offset-4">
                {content.lead}
              </strong>
            )}
            {content.lead && content.text && " — "}
            {content.text}
          </p>
        )}

        {(content.buttonLabel || content.note) && (
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            {content.buttonLabel && content.buttonLink && (
              <Link href={content.buttonLink} className={buttonClasses("primary", "lg")}>
                {content.buttonLabel}
                <ArrowRightIcon size={18} />
              </Link>
            )}
            {content.note && (
              <p className="flex items-center gap-2 text-sm text-foreground">
                <NavIcon icon="check" className="size-4 shrink-0 text-primary" aria-hidden="true" />
                {content.note}
              </p>
            )}
          </div>
        )}

        {(content.badges.length > 0 || content.rating.value > 0) && (
          <ul className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[var(--radius-card)] border border-line bg-background px-5 py-3.5 text-sm font-bold text-foreground shadow-sm shadow-black/5">
            {content.badges.map((badge) => (
              <li key={badge.label} className="flex items-center gap-2">
                {badge.icon && <NavIcon icon={badge.icon} className="size-4 shrink-0 text-primary" aria-hidden="true" />}
                {badge.label}
              </li>
            ))}
            {content.rating.value > 0 && (
              <li className="flex items-center gap-2">
                <StarRating rating={content.rating.value} size={15} />
                <span>{content.rating.value.toFixed(1)}</span>
                {content.rating.label &&
                  (content.rating.link ? (
                    <a
                      href={content.rating.link}
                      {...(external(content.rating.link) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="font-normal text-muted hover:text-primary hover:underline"
                    >
                      · {content.rating.label} ↗
                    </a>
                  ) : (
                    <span className="font-normal text-muted">· {content.rating.label}</span>
                  ))}
              </li>
            )}
          </ul>
        )}
      </div>

      {/* Pictures */}
      {active && (
        <div aria-roledescription={slides.length > 1 ? "carousel" : undefined} aria-label="Featured products">
          <div className="relative mx-auto aspect-[4/3] w-full max-w-xl">
            {slides.map((slide, i) => {
              const picture = (
                <Image
                  src={slide.image.src}
                  alt={slide.image.alt}
                  fill
                  priority={i === 0}
                  sizes="(min-width: 1024px) 560px, 90vw"
                  unoptimized={slide.image.isSvg}
                  className="rounded-[var(--radius-card)] object-contain drop-shadow-xl"
                />
              );
              return (
                <div
                  key={`${slide.image.id}-${i}`}
                  aria-hidden={i !== current}
                  inert={i !== current}
                  className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${
                    i === current ? "opacity-100" : "opacity-0"
                  }`}
                >
                  {slide.link ? (
                    <Link href={slide.link} className="block size-full" aria-label={slide.caption || slide.image.alt}>
                      {picture}
                    </Link>
                  ) : (
                    picture
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 lg:justify-between">
            {slides.length > 1 && (
              <div className="flex items-center gap-2">
                {rotates && <RotatePauseButton paused={paused} onClick={togglePause} className="-ml-1.5" />}
                {slides.map((slide, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => go(i)}
                    aria-label={`Show ${slide.caption || `picture ${i + 1}`}`}
                    aria-current={i === current}
                    className={`h-2 rounded-full transition-all ${i === current ? "w-7 bg-primary" : "w-2 bg-primary/30 hover:bg-primary/60"}`}
                  />
                ))}
              </div>
            )}
            {/* Every caption sits in the same spot, so the area is always as
                tall as the longest one and the banner never changes height. */}
            {slides.some((slide) => slide.caption || slide.captionText) && (
              <div aria-live={rotates && !paused ? "off" : "polite"} className="grid min-w-0 flex-1 text-sm text-muted">
                {slides.map((slide, i) => (
                  <p
                    key={i}
                    aria-hidden={i !== current}
                    className={`[grid-area:1/1] text-center lg:text-right ${i === current ? "" : "invisible"}`}
                  >
                    {slide.caption && <strong className="text-foreground">{slide.caption}</strong>}
                    {slide.caption && slide.captionText && " · "}
                    {slide.captionText}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

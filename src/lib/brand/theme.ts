import type { CSSProperties } from "react";
import type { SiteSettings } from "@/lib/validation/settings";
import { FONT_STACKS } from "@/lib/brand/fonts";

/**
 * Turns the brand settings into CSS variables (design tokens).
 * globals.css maps these variables to Tailwind colour and font names,
 * so components use names like `bg-primary` and never raw colour codes.
 */

/** Relative luminance (WCAG) of a #RRGGBB colour. */
function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** Black or white, whichever reads better on top of `hex`. */
export function readableTextOn(hex: string): string {
  const l = luminance(hex);
  const contrastWithWhite = 1.05 / (l + 0.05);
  const contrastWithBlack = (l + 0.05) / 0.05;
  return contrastWithWhite >= contrastWithBlack ? "#FFFFFF" : "#000000";
}

export function themeStyle(settings: SiteSettings): CSSProperties {
  const { colors, fonts } = settings;
  return {
    "--brand-primary": colors.primary,
    "--brand-on-primary": readableTextOn(colors.primary),
    "--brand-secondary": colors.secondary,
    "--brand-on-secondary": readableTextOn(colors.secondary),
    "--brand-accent": colors.accent,
    "--brand-on-accent": readableTextOn(colors.accent),
    "--brand-background": colors.background,
    "--brand-text": colors.text,
    "--brand-font-heading": FONT_STACKS[fonts.heading],
    "--brand-font-body": FONT_STACKS[fonts.body],
  } as CSSProperties;
}

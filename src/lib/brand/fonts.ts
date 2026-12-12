/**
 * Fonts the site owner can choose in site settings.
 *
 * Only names on this list are accepted, so a settings value can never inject
 * arbitrary CSS. Each choice maps to a full font stack with fallbacks.
 * Most are system fonts (already on visitors' devices, nothing to download).
 *
 * Avenir is a paid font: Macs and iPhones have it built in, other devices
 * fall back to Nunito Sans, a free look-alike stored with the site
 * (loaded in src/app/layout.tsx as --font-nunito-sans). To show real Avenir
 * everywhere, buy a web licence and add the font files.
 *
 * Poppins is a free Google font stored with the site (no request to Google
 * when a visitor opens a page), loaded in src/app/layout.tsx as --font-poppins.
 */
export const FONT_STACKS = {
  Poppins: 'var(--font-poppins), Poppins, Arial, sans-serif',
  Avenir: '"Avenir Next", Avenir, var(--font-nunito-sans), "Nunito Sans", Arial, sans-serif',
  Arial: 'Arial, "Helvetica Neue", Helvetica, sans-serif',
  Helvetica: '"Helvetica Neue", Helvetica, Arial, sans-serif',
  Verdana: "Verdana, Geneva, Tahoma, sans-serif",
  Tahoma: "Tahoma, Verdana, Segoe, sans-serif",
  "Trebuchet MS": '"Trebuchet MS", "Lucida Grande", sans-serif',
  Georgia: 'Georgia, "Times New Roman", serif',
  "System UI": 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
} as const;

export type FontChoice = keyof typeof FONT_STACKS;

export const FONT_CHOICES = Object.keys(FONT_STACKS) as [FontChoice, ...FontChoice[]];

/**
 * Fonts the site owner can choose in site settings.
 *
 * Only names on this list are accepted, so a settings value can never inject
 * arbitrary CSS. Each choice maps to a full font stack with fallbacks.
 * These are system fonts (already on visitors' devices, nothing to download).
 * To offer Google Fonts later, add them here and load them in the root layout.
 */
export const FONT_STACKS = {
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

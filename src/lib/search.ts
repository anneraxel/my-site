/**
 * Word-start matching used by search and search suggestions:
 * "pol shi" matches "Polo Shirt 1" because every typed word is the
 * beginning of a word in the product text.
 */

export const MIN_SUGGEST_LENGTH = 3;

/** Lower-case words (letters and numbers only) from any text. */
export function toWords(text: string): string[] {
  return text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

/** True when every query word is the start of some word in the text. */
export function matchesWordStarts(textWords: string[], queryWords: string[]): boolean {
  return queryWords.every((q) => textWords.some((w) => w.startsWith(q)));
}

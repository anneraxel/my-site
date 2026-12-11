/** Sort choices for product lists (/products "Sort by" menu). */
export const SORT_OPTIONS = [
  ["featured", "Featured"],
  ["newest", "Newest"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
  ["name", "Name (A–Z)"],
] as const;

export type SortValue = (typeof SORT_OPTIONS)[number][0];

export function parseSort(value: string): SortValue {
  return SORT_OPTIONS.some(([v]) => v === value) ? (value as SortValue) : "featured";
}

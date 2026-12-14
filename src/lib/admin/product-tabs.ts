/** The tabs of the product editor, in order. Shared by the editor and the products list's Action menu. */
export const PRODUCT_TAB_IDS = ["details", "description", "pictures", "price", "settings", "google"] as const;

export type ProductTab = (typeof PRODUCT_TAB_IDS)[number];

/** Turns a ?tab=… value from the address bar into a tab, or undefined if it isn't one. */
export function toProductTab(value: unknown): ProductTab | undefined {
  return PRODUCT_TAB_IDS.find((t) => t === value);
}

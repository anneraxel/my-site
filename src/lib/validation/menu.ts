import { z } from "zod";

/**
 * The menu editor form: a whole menu (header, footer or homepage sidebar)
 * as a tree of up to three levels.
 */

export const MENU_LINK_TYPES = ["page", "category", "tag", "product", "url", "none"] as const;
export type MenuLinkType = (typeof MENU_LINK_TYPES)[number];
export const MENU_MAX_DEPTH = 3;
export const MENU_MAX_ITEMS = 200;

const text = (max: number, label: string) => z.string().trim().max(max, `${label} is too long`);
const optionalId = z.uuid().nullable();

const itemFields = {
  /** Existing item id, or null for a new item. */
  id: optionalId,
  label: z.string().trim().min(1, "Please enter the menu text").max(80, "Menu text is too long"),
  description: text(200, "Description"),
  link_type: z.enum(MENU_LINK_TYPES),
  url: text(500, "Link"),
  page_id: optionalId,
  category_id: optionalId,
  tag_id: optionalId,
  product_id: optionalId,
  image_id: optionalId,
  icon: text(40, "Icon"),
  open_in_new_tab: z.boolean(),
  is_visible: z.boolean(),
};

type ItemCore = { [K in keyof typeof itemFields]: z.input<(typeof itemFields)[K]> };
export type MenuFormItem = ItemCore & { children: MenuFormItem[] };

/** The chosen link type must have its target filled in. */
function checkLink(item: z.infer<z.ZodObject<typeof itemFields>>, ctx: z.RefinementCtx) {
  const missing = (path: string, message: string) => ctx.addIssue({ code: "custom", message, path: [path] });
  switch (item.link_type) {
    case "url":
      if (!((item.url.startsWith("/") && !item.url.startsWith("//") && !/\s/.test(item.url)) || /^(https:\/\/|mailto:|tel:)\S+$/.test(item.url))) {
        missing("url", "Use a page path like /contact, or a full link starting with https://");
      }
      break;
    case "page":
      if (!item.page_id) missing("page_id", "Choose a page");
      break;
    case "category":
      if (!item.category_id) missing("category_id", "Choose a category");
      break;
    case "tag":
      if (!item.tag_id) missing("tag_id", "Choose a collection");
      break;
    case "product":
      if (!item.product_id) missing("product_id", "Choose a product");
      break;
    case "none":
      break;
  }
}

const level3 = z.object({ ...itemFields, children: z.array(z.never()).max(0, "Menus can only be three levels deep") }).superRefine(checkLink);
const level2 = z.object({ ...itemFields, children: z.array(level3).max(60) }).superRefine(checkLink);
const level1 = z.object({ ...itemFields, children: z.array(level2).max(60) }).superRefine(checkLink);

export const menuFormSchema = z
  .object({
    menu_id: z.uuid(),
    items: z.array(level1).max(60),
  })
  .refine((m) => countItems(m.items) <= MENU_MAX_ITEMS, `A menu can have up to ${MENU_MAX_ITEMS} items`);

export function countItems(items: { children: unknown[] }[]): number {
  return items.reduce((n, i) => n + 1 + countItems(i.children as { children: unknown[] }[]), 0);
}

export type MenuFormValues = { menu_id: string; items: MenuFormItem[] };

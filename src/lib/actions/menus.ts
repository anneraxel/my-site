"use server";

import { updateTag } from "next/cache";
import type { PostgrestError } from "@supabase/supabase-js";
import { requireRole } from "@/lib/auth";
import { CACHE_TAGS } from "@/lib/data/cache-tags";
import { createServerDb } from "@/lib/supabase/server";
import { menuFormSchema, type MenuLinkType } from "@/lib/validation/menu";
import { failed, invalid, type ActionResult } from "./result";

/**
 * Menu writes (admin and up). The role is checked here and again by the
 * database, and the input is validated with Zod. Menus have no drafts: the
 * whole menu is replaced in one transaction (save_menu in
 * supabase/migrations/0004_save_menu.sql) and shows on the website straight away.
 */

interface SavedItem {
  id: string | null;
  label: string;
  description: string;
  link_type: MenuLinkType;
  url: string;
  page_id: string | null;
  category_id: string | null;
  tag_id: string | null;
  product_id: string | null;
  image_id: string | null;
  icon: string;
  open_in_new_tab: boolean;
  is_visible: boolean;
  children: SavedItem[];
}

/** Keeps only the link target that matches the link type (the database allows exactly one). */
function clean(item: SavedItem): SavedItem {
  const t = item.link_type;
  return {
    id: item.id,
    label: item.label,
    description: item.description,
    link_type: t,
    url: t === "url" ? item.url : "",
    page_id: t === "page" ? item.page_id : null,
    category_id: t === "category" ? item.category_id : null,
    tag_id: t === "tag" ? item.tag_id : null,
    product_id: t === "product" ? item.product_id : null,
    image_id: item.image_id,
    icon: /^[a-z0-9-]{1,40}$/.test(item.icon) ? item.icon : "",
    open_in_new_tab: t === "url" && item.open_in_new_tab,
    is_visible: item.is_visible,
    children: item.children.map(clean),
  };
}

function problem(error: PostgrestError): ActionResult {
  if (error.code === "42501") return failed("Your account isn't allowed to change menus.");
  if (error.code === "23503") return failed("A page, category, collection, product or picture in this menu no longer exists. Please reload the page and try again.");
  if (error.code === "23514") return failed("One of the fields is too long or not allowed. Please check the menu and try again.");
  if (error.code === "PGRST202" || error.code === "42883") {
    return failed("Menus can't be saved yet: the database update 0004_save_menu.sql hasn't been run in Supabase.");
  }
  if ((error.code === "22023" || error.code === "P0001") && error.message) return failed(error.message);
  return failed(`Saving didn't work. Please try again. (${error.message})`);
}

export async function saveMenu(input: unknown): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = menuFormSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const db = await createServerDb();
  const items = (parsed.data.items as SavedItem[]).map(clean);
  const { error } = await db.rpc("save_menu", { p_menu_id: parsed.data.menu_id, p_items: items });
  if (error) return problem(error);

  updateTag(CACHE_TAGS.menus);
  return { ok: true, message: "Saved. The website shows this menu now." };
}

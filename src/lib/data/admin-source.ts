import "server-only";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerDb } from "@/lib/supabase/server";
import type {
  ActivityLogRow,
  CategoryRow,
  EnquiryItemRow,
  EnquiryRow,
  MediaRow,
  MenuItemRow,
  MenuRow,
  PageRow,
  ProductCategoryRow,
  ProductImageRow,
  ProductPriceOptionRow,
  ProductRow,
  ProductSpecRow,
  ProductTagRow,
  ProfileRow,
  RedirectRow,
  SiteSettingsRow,
  TagRow,
} from "@/lib/types";

/** A pending (unpublished) edit: product_drafts, page_drafts or site_settings_draft. */
export interface DraftRow {
  id: string;
  data: Record<string, unknown>;
  updated_at: string;
}

/**
 * Everything the admin screens show, read from Supabase AS the signed-in
 * person, so the database's Row Level Security decides what they get:
 * editors see drafts and hidden items but not enquiries or the activity log;
 * admins see those too. Loaded once per request and never cached between
 * requests (staff must always see the latest).
 */
export interface AdminData {
  media: MediaRow[];
  settings: SiteSettingsRow | null;
  settingsDraft: DraftRow | null;
  categories: CategoryRow[];
  tags: TagRow[];
  products: ProductRow[];
  productDrafts: DraftRow[];
  productCategories: ProductCategoryRow[];
  productTags: ProductTagRow[];
  productImages: ProductImageRow[];
  productSpecs: ProductSpecRow[];
  productPriceOptions: ProductPriceOptionRow[];
  pages: PageRow[];
  pageDrafts: DraftRow[];
  menus: MenuRow[];
  menuItems: MenuItemRow[];
  redirects: RedirectRow[];
  profiles: ProfileRow[];
  enquiries: EnquiryRow[];
  enquiryItems: EnquiryItemRow[];
  activity: ActivityLogRow[];
}

async function all<T>(db: SupabaseClient, table: string, orderBy: string[] = ["id"]): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    let query = db.from(table).select("*");
    for (const column of orderBy) query = query.order(column);
    const { data, error } = await query.range(from, from + 999);
    if (error) throw new Error(`Could not read ${table}: ${error.message}`);
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) return rows;
  }
}

export const getAdminData = cache(async (): Promise<AdminData> => {
  const db = await createServerDb();
  const [
    media,
    settingsRows,
    settingsDrafts,
    categories,
    tags,
    products,
    productDrafts,
    productCategories,
    productTags,
    productImages,
    productSpecs,
    productPriceOptions,
    pages,
    pageDrafts,
    menus,
    menuItems,
    redirects,
    profiles,
    enquiries,
    enquiryItems,
    activity,
  ] = await Promise.all([
    all<MediaRow>(db, "media"),
    all<SiteSettingsRow>(db, "site_settings"),
    all<{ id: number; data: Record<string, unknown>; updated_at: string }>(db, "site_settings_draft"),
    all<CategoryRow>(db, "categories"),
    all<TagRow>(db, "tags"),
    all<ProductRow & { search?: unknown }>(db, "products"),
    all<{ product_id: string; data: Record<string, unknown>; updated_at: string }>(db, "product_drafts", ["product_id"]),
    all<ProductCategoryRow>(db, "product_categories", ["product_id", "category_id"]),
    all<ProductTagRow>(db, "product_tags", ["product_id", "tag_id"]),
    all<ProductImageRow>(db, "product_images"),
    all<ProductSpecRow>(db, "product_specs"),
    all<ProductPriceOptionRow>(db, "product_price_options"),
    all<PageRow>(db, "pages"),
    all<{ page_id: string; data: Record<string, unknown>; updated_at: string }>(db, "page_drafts", ["page_id"]),
    all<MenuRow>(db, "menus"),
    all<MenuItemRow>(db, "menu_items"),
    all<RedirectRow>(db, "redirects"),
    all<ProfileRow>(db, "profiles"),
    all<EnquiryRow>(db, "enquiries"),
    all<EnquiryItemRow>(db, "enquiry_items"),
    // The newest 500 entries are plenty for the activity screen.
    db
      .from("activity_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500)
      .then(({ data, error }) => {
        if (error) throw new Error(`Could not read activity_log: ${error.message}`);
        return (data ?? []) as ActivityLogRow[];
      }),
  ]);

  return {
    media,
    settings: settingsRows[0] ?? null,
    settingsDraft: settingsDrafts[0] ? { id: "1", data: settingsDrafts[0].data, updated_at: settingsDrafts[0].updated_at } : null,
    categories,
    tags,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    products: products.map(({ search, ...p }) => ({ ...p, price_from: p.price_from === null ? null : Number(p.price_from) })),
    productDrafts: productDrafts.map((d) => ({ id: d.product_id, data: d.data, updated_at: d.updated_at })),
    productCategories,
    productTags,
    productImages,
    productSpecs,
    productPriceOptions,
    pages,
    pageDrafts: pageDrafts.map((d) => ({ id: d.page_id, data: d.data, updated_at: d.updated_at })),
    menus,
    menuItems,
    redirects,
    profiles,
    enquiries,
    enquiryItems,
    activity,
  };
});

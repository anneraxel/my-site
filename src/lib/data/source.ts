import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type {
  CategoryRow,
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
  RedirectRow,
  SiteSettingsRow,
  TagRow,
} from "@/lib/types";
import { publicDb, selectAll } from "@/lib/supabase/public";
import { CACHE_TAGS } from "./cache-tags";

/**
 * Everything the public website shows, read from Supabase in one go and
 * cached. The readers in this folder (products, catalog, menus, pages...)
 * filter and sort this in memory, which keeps search exactly as it was
 * (e.g. "pol" finds polo shirts) and is fast for a catalogue of this size.
 *
 * Row Level Security decides what comes back: published products and
 * pages, visible categories/collections/menu links, live settings. Drafts,
 * enquiries and accounts never reach the public site.
 *
 * Publishing in the admin calls revalidateTag for these tags, so changes
 * appear within seconds.
 */
export interface PublicData {
  media: MediaRow[];
  settings: SiteSettingsRow | null;
  categories: CategoryRow[];
  tags: TagRow[];
  products: ProductRow[];
  productCategories: ProductCategoryRow[];
  productTags: ProductTagRow[];
  productImages: ProductImageRow[];
  productSpecs: ProductSpecRow[];
  productPriceOptions: ProductPriceOptionRow[];
  pages: PageRow[];
  menus: MenuRow[];
  menuItems: MenuItemRow[];
  redirects: RedirectRow[];
}

export async function getPublicData(): Promise<PublicData> {
  "use cache";
  cacheLife("hours");
  cacheTag(...Object.values(CACHE_TAGS));

  const [
    media,
    settings,
    categories,
    tags,
    products,
    productCategories,
    productTags,
    productImages,
    productSpecs,
    productPriceOptions,
    pages,
    menus,
    menuItems,
    redirects,
  ] = await Promise.all([
    selectAll<MediaRow>("media"),
    publicDb()
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) throw new Error(`Could not read site_settings: ${error.message}`);
        return data as SiteSettingsRow | null;
      }),
    selectAll<CategoryRow>("categories"),
    selectAll<TagRow>("tags"),
    // The products table has a search column the website doesn't use; it is dropped below.
    selectAll<ProductRow & { search?: unknown }>("products"),
    selectAll<ProductCategoryRow>("product_categories", ["product_id", "category_id"]),
    selectAll<ProductTagRow>("product_tags", ["product_id", "tag_id"]),
    selectAll<ProductImageRow>("product_images"),
    selectAll<ProductSpecRow>("product_specs"),
    selectAll<ProductPriceOptionRow>("product_price_options"),
    selectAll<PageRow>("pages"),
    selectAll<MenuRow>("menus"),
    selectAll<MenuItemRow>("menu_items"),
    selectAll<RedirectRow>("redirects"),
  ]);

  return {
    media,
    settings,
    categories,
    tags,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    products: products.map(({ search, ...row }) => ({ ...row, price_from: row.price_from === null ? null : Number(row.price_from) })),
    productCategories,
    productTags,
    productImages,
    productSpecs,
    productPriceOptions,
    pages,
    menus,
    menuItems,
    redirects,
  };
}

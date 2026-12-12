/**
 * Row types that mirror the database tables in
 * supabase/migrations/0001_initial_schema.sql.
 *
 * Sample data (src/lib/data/sample) and, from Phase 4, Supabase rows use
 * these exact shapes, so components never need to change when the data
 * source changes. Keep this file in step with the migration.
 */

export type Uuid = string;
export type Timestamp = string; // ISO 8601, e.g. "2026-12-01T09:00:00Z"
export type ContentStatus = "draft" | "published" | "archived";

/** public.media */
export interface MediaRow {
  id: Uuid;
  storage_path: string; // path inside the "media" storage bucket
  file_name: string;
  mime_type:
    | "image/jpeg"
    | "image/png"
    | "image/webp"
    | "image/gif"
    | "image/svg+xml"
    | "image/avif";
  size_bytes: number;
  width: number | null;
  height: number | null;
  alt_text: string;
  folder: string;
  uploaded_by: Uuid | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

/** public.site_settings (the `data` column is validated by siteSettingsSchema) */
export interface SiteSettingsRow {
  id: 1;
  data: Record<string, unknown>;
  published_at: Timestamp | null;
  updated_by: Uuid | null;
  updated_at: Timestamp;
}

/** public.categories (max two levels: category > subcategory) */
export interface CategoryRow {
  id: Uuid;
  parent_id: Uuid | null;
  name: string;
  slug: string;
  description: string;
  image_id: Uuid | null;
  position: number;
  is_visible: boolean;
  seo_title: string | null;
  seo_description: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

/** public.tags (shown to visitors as "Collections") */
export interface TagRow {
  id: Uuid;
  name: string;
  slug: string;
  description: string;
  layout: "grid" | "ranked"; // "ranked" numbers the products, e.g. Best Sellers
  position: number;
  is_visible: boolean;
  seo_title: string | null;
  seo_description: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

/** public.products */
export interface ProductRow {
  id: Uuid;
  name: string;
  slug: string;
  code: string | null;
  short_description: string;
  description: string; // sanitised HTML
  price_from: number | null; // null = "Request a quote"
  price_suffix: string;
  min_order_qty: number | null;
  lead_time: string | null;
  badge: string | null;
  is_featured: boolean;
  sort_order: number;
  status: ContentStatus;
  seo_title: string | null;
  seo_description: string | null;
  og_image_id: Uuid | null;
  published_at: Timestamp | null;
  created_by: Uuid | null;
  updated_by: Uuid | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

/** public.product_categories */
export interface ProductCategoryRow {
  product_id: Uuid;
  category_id: Uuid;
  is_primary: boolean;
}

/** public.product_tags */
export interface ProductTagRow {
  product_id: Uuid;
  tag_id: Uuid;
}

/** public.product_images */
export interface ProductImageRow {
  id: Uuid;
  product_id: Uuid;
  media_id: Uuid;
  position: number;
  alt_text: string | null;
}

/** public.product_specs */
export interface ProductSpecRow {
  id: Uuid;
  product_id: Uuid;
  label: string;
  value: string;
  position: number;
}

/** One way to decorate a product, with a before-tax price per piece for each quantity. */
export interface ProductPriceOptionRow {
  id: Uuid;
  product_id: Uuid;
  name: string;
  method: string;
  image_id: Uuid | null;
  position: number;
  /** Validated with priceTiersSchema (src/lib/pricing.ts) before use. */
  tiers: unknown;
}

/** One section ("block") of a page. `props` is validated per type with Zod. */
export interface BlockRow {
  id: string;
  type:
    | "hero_slider"
    | "category_grid"
    | "product_row"
    | "features"
    | "process_steps"
    | "logo_strip"
    | "testimonials"
    | "faq"
    | "rich_text"
    | "image_text"
    | "cta_banner"
    | "contact_form"
    | "enquiry_form"
    | "category_rows";
  visible: boolean;
  props: Record<string, unknown>;
}

/** public.pages */
export interface PageRow {
  id: Uuid;
  slug: string;
  title: string;
  is_system: boolean;
  status: ContentStatus;
  content: { blocks: BlockRow[] };
  seo_title: string | null;
  seo_description: string | null;
  og_image_id: Uuid | null;
  published_at: Timestamp | null;
  created_by: Uuid | null;
  updated_by: Uuid | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

/** public.redirects */
export interface RedirectRow {
  id: Uuid;
  from_path: string;
  to_path: string;
  status_code: 301 | 302 | 307 | 308;
  created_at: Timestamp;
  updated_at: Timestamp;
}

/** public.menus */
export interface MenuRow {
  id: Uuid;
  key: string; // "header" | "footer"
  name: string;
  created_at: Timestamp;
  updated_at: Timestamp;
}

/** public.menu_items (max three levels) */
export interface MenuItemRow {
  id: Uuid;
  menu_id: Uuid;
  parent_id: Uuid | null;
  label: string;
  description: string | null;
  link_type: "url" | "page" | "category" | "tag" | "product" | "none";
  url: string | null;
  page_id: Uuid | null;
  category_id: Uuid | null;
  tag_id: Uuid | null;
  product_id: Uuid | null;
  image_id: Uuid | null;
  icon: string | null; // a name from NAV_ICON_NAMES (src/components/ui/icons.tsx)
  open_in_new_tab: boolean;
  is_visible: boolean;
  position: number;
  created_at: Timestamp;
  updated_at: Timestamp;
}

/** public.profiles (one per admin account) */
export interface ProfileRow {
  id: Uuid;
  email: string;
  full_name: string;
  role: "editor" | "admin" | "owner";
  is_active: boolean; // new accounts have no access until an owner activates them
  created_at: Timestamp;
  updated_at: Timestamp;
}

export type EnquiryStatus = "new" | "in_progress" | "quoted" | "won" | "closed" | "spam";

/** public.enquiries */
export interface EnquiryRow {
  id: Uuid;
  reference: string; // e.g. "ENQ-1001"
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  message: string;
  budget: string | null;
  deadline: string | null; // date, e.g. "2027-01-15"
  source_path: string | null;
  status: EnquiryStatus;
  assigned_to: Uuid | null;
  internal_notes: string;
  created_at: Timestamp;
  updated_at: Timestamp;
}

/** public.enquiry_items */
export interface EnquiryItemRow {
  id: Uuid;
  enquiry_id: Uuid;
  product_id: Uuid | null;
  product_name: string;
  quantity: number;
  notes: string | null;
}

/** public.activity_log */
export interface ActivityLogRow {
  id: number;
  actor_id: Uuid | null;
  action: string;
  entity_type: string;
  entity_id: Uuid | null;
  details: Record<string, unknown>;
  created_at: Timestamp;
}

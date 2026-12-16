import "server-only";
import { getAdminData, type AdminData } from "./admin-source";
import type { CategoryRow, EnquiryStatus, MediaRow } from "@/lib/types";
import { ROLE_LABELS, type AppRole } from "@/lib/auth-roles";
import type { ContentStatus } from "@/lib/types";
import { productFormSchema, type ProductFormValues } from "@/lib/validation/product";
import type { CategoryFormValues, CollectionFormValues } from "@/lib/validation/catalog";
import { siteSettingsSchema, type SiteSettingsFormValues } from "@/lib/validation/settings";
import type { MenuFormItem, MenuLinkType } from "@/lib/validation/menu";
import { pageFormSchema, SECTION_TYPES, type PageFormValues, type SectionValue } from "@/lib/validation/page";
import { priceTiersSchema } from "@/lib/pricing";
import { matchesWordStarts, toWords } from "@/lib/search";
import { toImageData, type ImageData } from "./media";

/**
 * Reads for the admin dashboard. Staff see drafts and unpublished items too,
 * so these are never cached for the public site.
 * Read from Supabase as the signed-in person (see admin-source.ts), so RLS applies.
 */

export interface DashboardCounts {
  products: { total: number; published: number; drafts: number };
  categories: number;
  collections: number;
  media: number;
  pages: { total: number; published: number };
}

export async function getDashboardCounts(): Promise<DashboardCounts> {
  const d = await getAdminData();
  return {
    products: {
      total: d.products.length,
      published: d.products.filter((p) => p.status === "published").length,
      drafts: d.products.filter((p) => p.status === "draft").length,
    },
    categories: d.categories.length,
    collections: d.tags.length,
    media: d.media.length,
    pages: {
      total: d.pages.length,
      published: d.pages.filter((p) => p.status === "published").length,
    },
  };
}

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

export interface AdminProductListItem {
  id: string;
  name: string;
  slug: string;
  code: string;
  status: ContentStatus;
  priceFrom: number | null;
  badge: string;
  category: string;
  cover: ImageData | null;
  updatedAt: string;
  /** The first few "Product details" rows (e.g. Sizes: S/M/L/XL). */
  specs: { label: string; value: string }[];
  minOrderQty: number | null;
  leadTime: string;
  /** How many Instant Price Quote options the product has. */
  priceOptionCount: number;
  /** Names of the collections it is in (e.g. Best Sellers). */
  collections: string[];
  isFeatured: boolean;
  /** Lower numbers come first on the website. */
  sortOrder: number;
}

export interface AdminProductFilters {
  q?: string;
  categoryId?: string;
  status?: ContentStatus;
  /** "sort": by the Sort number (lowest first). Otherwise most recently changed first. */
  order?: "sort";
}

const coverFor = (d: AdminData, productId: string): ImageData | null => {
  const first = d.productImages
    .filter((i) => i.product_id === productId)
    .sort((a, b) => a.position - b.position)[0];
  const media = first && d.media.find((m) => m.id === first.media_id);
  return media ? toImageData(media, first.alt_text) : null;
};

/** All products (any status) for the admin list, newest edits first. */
export async function getAdminProducts(filters: AdminProductFilters = {}): Promise<AdminProductListItem[]> {
  const d = await getAdminData();
  const words = toWords(filters.q ?? "");
  const inCategory = (productId: string, categoryId: string) => {
    const childIds = d.categories.filter((c) => c.parent_id === categoryId).map((c) => c.id);
    return d.productCategories.some(
      (pc) => pc.product_id === productId && (pc.category_id === categoryId || childIds.includes(pc.category_id)),
    );
  };

  return d.products
    .filter((p) => !filters.status || p.status === filters.status)
    .filter((p) => !filters.categoryId || inCategory(p.id, filters.categoryId))
    .filter((p) => words.length === 0 || matchesWordStarts(toWords(`${p.name} ${p.code ?? ""} ${p.slug}`), words))
    .map((p) => {
      const primary = d.productCategories.find((pc) => pc.product_id === p.id && pc.is_primary);
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        code: p.code ?? "",
        status: p.status,
        priceFrom: p.price_from,
        badge: p.badge ?? "",
        category: d.categories.find((c) => c.id === primary?.category_id)?.name ?? "",
        cover: coverFor(d, p.id),
        updatedAt: p.updated_at,
        specs: d.productSpecs
          .filter((s) => s.product_id === p.id)
          .sort((a, b) => a.position - b.position)
          .slice(0, 3)
          .map((s) => ({ label: s.label, value: s.value })),
        minOrderQty: p.min_order_qty,
        leadTime: p.lead_time ?? "",
        priceOptionCount: d.productPriceOptions.filter((o) => o.product_id === p.id).length,
        collections: d.productTags
          .filter((pt) => pt.product_id === p.id)
          .map((pt) => d.tags.find((t) => t.id === pt.tag_id)?.name)
          .filter((n): n is string => Boolean(n)),
        isFeatured: p.is_featured,
        sortOrder: p.sort_order,
      };
    })
    .sort((a, b) =>
      filters.order === "sort"
        ? a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "en", { numeric: true })
        : b.updatedAt.localeCompare(a.updatedAt) || a.name.localeCompare(b.name, "en", { numeric: true }),
    );
}

export interface AdminProductForm {
  id: string | null; // null = new product
  status: ContentStatus;
  publishedAt: string | null;
  updatedAt: string | null;
  /** There are saved changes that are not on the website yet. */
  hasDraft: boolean;
  /** The Sort number (lower comes first on the website). */
  sortOrder: number;
  values: ProductFormValues;
}

export const EMPTY_PRODUCT_VALUES: ProductFormValues = {
  name: "",
  slug: "",
  code: "",
  short_description: "",
  description: "",
  price_from: null,
  price_suffix: "/pc",
  min_order_qty: null,
  lead_time: "",
  badge: "",
  is_featured: false,
  seo_title: "",
  seo_description: "",
  categories: [],
  tag_ids: [],
  images: [],
  specs: [],
  price_options: [],
};

/**
 * One product as the edit form needs it.
 * Phase 4: if a draft exists (product_drafts), the form opens the draft instead.
 */
export async function getAdminProduct(id: string): Promise<AdminProductForm | null> {
  const d = await getAdminData();
  const p = d.products.find((row) => row.id === id);
  if (!p) return null;
  // Saved but unpublished changes win, so the form shows what was last saved.
  const draftRow = d.productDrafts.find((x) => x.id === id);
  const draft = draftRow ? productFormSchema.safeParse(draftRow.data) : null;
  if (draft?.success) {
    return { id: p.id, status: p.status, publishedAt: p.published_at, updatedAt: draftRow!.updated_at, hasDraft: true, sortOrder: p.sort_order, values: draft.data };
  }
  const byPosition = <T extends { position: number }>(a: T, b: T) => a.position - b.position;
  return {
    id: p.id,
    status: p.status,
    publishedAt: p.published_at,
    updatedAt: p.updated_at,
    hasDraft: false,
    sortOrder: p.sort_order,
    values: {
      name: p.name,
      slug: p.slug,
      code: p.code ?? "",
      short_description: p.short_description,
      description: p.description,
      price_from: p.price_from,
      price_suffix: p.price_suffix,
      min_order_qty: p.min_order_qty,
      lead_time: p.lead_time ?? "",
      badge: p.badge ?? "",
      is_featured: p.is_featured,
      seo_title: p.seo_title ?? "",
      seo_description: p.seo_description ?? "",
      categories: d.productCategories
        .filter((pc) => pc.product_id === id)
        .map((pc) => ({ category_id: pc.category_id, is_primary: pc.is_primary })),
      tag_ids: d.productTags.filter((pt) => pt.product_id === id).map((pt) => pt.tag_id),
      images: d.productImages
        .filter((i) => i.product_id === id)
        .sort(byPosition)
        .map((i) => ({ media_id: i.media_id, alt_text: i.alt_text ?? "" })),
      specs: d.productSpecs
        .filter((s) => s.product_id === id)
        .sort(byPosition)
        .map((s) => ({ label: s.label, value: s.value })),
      price_options: d.productPriceOptions
        .filter((o) => o.product_id === id)
        .sort(byPosition)
        .map((o) => ({ name: o.name, method: o.method, tiers: priceTiersSchema.parse(o.tiers) })),
    },
  };
}

export interface ProductFormChoices {
  categories: { id: string; name: string; parentName: string | null }[];
  collections: { id: string; name: string }[];
  images: ImageData[];
  /** Used to warn about a web address that another product already uses. */
  takenSlugs: { id: string; slug: string }[];
}

export async function getProductFormChoices(): Promise<ProductFormChoices> {
  const d = await getAdminData();
  const name = (id: string | null) => d.categories.find((c) => c.id === id)?.name ?? null;
  return {
    categories: [...d.categories]
      .sort((a, b) => a.position - b.position)
      .map((c) => ({ id: c.id, name: c.name, parentName: name(c.parent_id) })),
    collections: d.tags.map((t) => ({ id: t.id, name: t.name })),
    images: mediaRows(d).map((m) => toImageData(m)),
    takenSlugs: d.products.map((p) => ({ id: p.id, slug: p.slug })),
  };
}

export interface CategoryFilterChoice {
  id: string;
  name: string;
  /** Its subcategories, in the order of the category list. */
  children: { id: string; name: string }[];
}

/** Main categories with their subcategories, for the products list filter. */
export async function getAdminCategoryFilterChoices(): Promise<CategoryFilterChoice[]> {
  const d = await getAdminData();
  const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;
  return d.categories
    .filter((c) => c.parent_id === null)
    .sort(byPosition)
    .map((c) => ({
      id: c.id,
      name: c.name,
      children: d.categories
        .filter((x) => x.parent_id === c.id)
        .sort(byPosition)
        .map((x) => ({ id: x.id, name: x.name })),
    }));
}

/* ------------------------------------------------------------------ */
/* Categories and collections                                          */
/* ------------------------------------------------------------------ */

export async function categoryUsage(id: string): Promise<{ products: number; children: number }> {
  const d = await getAdminData();
  return {
    products: d.productCategories.filter((pc) => pc.category_id === id).length,
    children: d.categories.filter((c) => c.parent_id === id).length,
  };
}

/** Ids in one list, to check a new order contains exactly these (nothing added or lost). */
export async function categorySiblingIds(parentId: string | null): Promise<string[]> {
  const d = await getAdminData();
  return d.categories.filter((c) => c.parent_id === parentId).map((c) => c.id);
}
export async function collectionIds(): Promise<string[]> {
  const d = await getAdminData();
  return d.tags.map((t) => t.id);
}

export async function collectionUsage(id: string): Promise<{ products: number }> {
  const d = await getAdminData();
  return { products: d.productTags.filter((pt) => pt.tag_id === id).length };
}

export interface AdminCategoryItem {
  id: string;
  name: string;
  slug: string;
  isVisible: boolean;
  image: ImageData | null;
  products: number;
  children: AdminCategoryItem[];
}

const imageById = (d: AdminData, id: string | null) => {
  const m = id ? d.media.find((x) => x.id === id) : undefined;
  return m ? toImageData(m) : null;
};

/** Categories as a two-level tree, in their display order. */
export async function getAdminCategories(): Promise<AdminCategoryItem[]> {
  const d = await getAdminData();
  const byPos = [...d.categories].sort((a, b) => a.position - b.position);
  const item = (c: CategoryRow): AdminCategoryItem => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    isVisible: c.is_visible,
    image: imageById(d, c.image_id),
    products: d.productCategories.filter((pc) => pc.category_id === c.id).length,
    children: byPos.filter((x) => x.parent_id === c.id).map(item),
  });
  return byPos.filter((c) => c.parent_id === null).map(item);
}

export interface AdminCategoryForm {
  id: string | null;
  values: CategoryFormValues;
  hasChildren: boolean;
}

export async function getAdminCategory(id: string): Promise<AdminCategoryForm | null> {
  const d = await getAdminData();
  const c = d.categories.find((x) => x.id === id);
  if (!c) return null;
  return {
    id: c.id,
    hasChildren: d.categories.some((x) => x.parent_id === id),
    values: {
      name: c.name,
      slug: c.slug,
      description: c.description,
      parent_id: c.parent_id,
      image_id: c.image_id,
      is_visible: c.is_visible,
      seo_title: c.seo_title ?? "",
      seo_description: c.seo_description ?? "",
    },
  };
}

export async function getParentCategoryChoices(): Promise<{ id: string; name: string }[]> {
  return (await getAdminCategoryFilterChoices()).map(({ id, name }) => ({ id, name }));
}

export interface AdminCollectionItem {
  id: string;
  name: string;
  slug: string;
  layout: "grid" | "ranked";
  isVisible: boolean;
  products: number;
}

export async function getAdminCollections(): Promise<AdminCollectionItem[]> {
  const d = await getAdminData();
  return [...d.tags]
    .sort((a, b) => a.position - b.position)
    .map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      layout: t.layout,
      isVisible: t.is_visible,
      products: d.productTags.filter((pt) => pt.tag_id === t.id).length,
    }));
}

export async function getAdminCollection(id: string): Promise<{ id: string; values: CollectionFormValues } | null> {
  const d = await getAdminData();
  const t = d.tags.find((x) => x.id === id);
  if (!t) return null;
  return {
    id: t.id,
    values: {
      name: t.name,
      slug: t.slug,
      description: t.description,
      layout: t.layout,
      is_visible: t.is_visible,
      seo_title: t.seo_title ?? "",
      seo_description: t.seo_description ?? "",
    },
  };
}

export async function getTakenSlugs(kind: "category" | "collection"): Promise<{ id: string; slug: string }[]> {
  const d = await getAdminData();
  const rows = kind === "category" ? d.categories : d.tags;
  return rows.map((r) => ({ id: r.id, slug: r.slug }));
}

/* ------------------------------------------------------------------ */
/* Media library                                                       */
/* ------------------------------------------------------------------ */

/** Every picture in the media library, newest first (read from Supabase as the signed-in person). */
function mediaRows(d: AdminData): MediaRow[] {
  return [...d.media].sort((a, b) => b.created_at.localeCompare(a.created_at) || a.storage_path.localeCompare(b.storage_path));
}

export interface MediaUse {
  label: string;
  href: string;
}

/** Everywhere a picture is used (pictures in use cannot be deleted). */
export async function mediaUsage(id: string): Promise<MediaUse[]> {
  const d = await getAdminData();
  const uses: MediaUse[] = [];
  for (const pi of d.productImages.filter((i) => i.media_id === id)) {
    const p = d.products.find((x) => x.id === pi.product_id);
    if (p) uses.push({ label: `Product: ${p.name}`, href: `/admin/products/${p.id}` });
  }
  for (const c of d.categories.filter((x) => x.image_id === id)) {
    uses.push({ label: `Category: ${c.name}`, href: `/admin/categories/${c.id}` });
  }
  for (const m of d.menuItems.filter((x) => x.image_id === id)) {
    uses.push({ label: `Menu: ${m.label}`, href: "/admin/navigation" });
  }
  const settings = JSON.stringify(d.settings?.data ?? {});
  if (settings.includes(id)) uses.push({ label: "Site settings (logo or sharing picture)", href: "/admin/settings" });
  for (const page of d.pages) {
    if (JSON.stringify(page.content).includes(id)) {
      uses.push({ label: `Page: ${page.title}`, href: page.slug === "home" ? "/admin/homepage" : `/admin/pages/${page.id}` });
    }
  }
  return uses;
}

export interface AdminMediaItem extends ImageData {
  fileName: string;
  folder: string;
  sizeBytes: number;
  mimeType: string;
  uses: number;
}

export async function getAdminMedia(filters: { q?: string; folder?: string } = {}): Promise<AdminMediaItem[]> {
  const d = await getAdminData();
  const q = (filters.q ?? "").trim().toLowerCase();
  const rows = mediaRows(d)
    .filter((m) => !filters.folder || m.folder === filters.folder)
    .filter((m) => !q || `${m.file_name} ${m.alt_text}`.toLowerCase().includes(q));
  return Promise.all(
    rows.map(async (m) => ({
      ...toImageData(m),
      fileName: m.file_name,
      folder: m.folder,
      sizeBytes: m.size_bytes,
      mimeType: m.mime_type,
      uses: (await mediaUsage(m.id)).length,
    })),
  );
}

export async function getMediaFolders(): Promise<string[]> {
  const d = await getAdminData();
  return [...new Set(mediaRows(d).map((m) => m.folder))].sort();
}

export async function getAdminMediaItem(id: string): Promise<(AdminMediaItem & { usedIn: MediaUse[] }) | null> {
  const d = await getAdminData();
  const m = mediaRows(d).find((x) => x.id === id);
  if (!m) return null;
  const usedIn = await mediaUsage(id);
  return {
    ...toImageData(m),
    alt: m.alt_text,
    fileName: m.file_name,
    folder: m.folder,
    sizeBytes: m.size_bytes,
    mimeType: m.mime_type,
    uses: usedIn.length,
    usedIn,
  };
}

/** All pictures, for picture pickers. */
export async function getImageChoices(): Promise<ImageData[]> {
  const d = await getAdminData();
  return mediaRows(d).map((m) => toImageData(m));
}

/* ------------------------------------------------------------------ */
/* Pages and homepage                                                  */
/* ------------------------------------------------------------------ */

/** Where a page is shown on the public website. */
export function publicPathForPage(slug: string): string {
  if (slug === "home") return "/";
  if (slug === "products") return "/products";
  return `/${slug}`;
}

export interface AdminPageListItem {
  id: string;
  title: string;
  slug: string;
  path: string;
  status: ContentStatus;
  isSystem: boolean;
  sections: number;
  hiddenSections: number;
}

export async function getAdminPages(): Promise<AdminPageListItem[]> {
  const d = await getAdminData();
  return d.pages.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    path: publicPathForPage(p.slug),
    status: p.status,
    isSystem: p.is_system,
    sections: p.content.blocks.length,
    hiddenSections: p.content.blocks.filter((b) => !b.visible).length,
  }));
}

export async function getAdminPageMeta(id: string): Promise<{ id: string; title: string; slug: string; isSystem: boolean } | null> {
  const d = await getAdminData();
  const p = d.pages.find((x) => x.id === id);
  return p ? { id: p.id, title: p.title, slug: p.slug, isSystem: p.is_system } : null;
}

export interface AdminPageForm {
  id: string;
  isSystem: boolean;
  status: ContentStatus;
  path: string;
  /** There is a saved draft that isn't on the website yet. */
  hasDraft: boolean;
  values: PageFormValues;
}

/** One page for the editor: the saved draft if there is one, else the live page. */
export async function getAdminPage(idOrSlug: { id: string } | { slug: string }): Promise<AdminPageForm | null> {
  const d = await getAdminData();
  const p = d.pages.find((x) => ("id" in idOrSlug ? x.id === idOrSlug.id : x.slug === idOrSlug.slug));
  if (!p) return null;
  const draftRow = d.pageDrafts.find((x) => x.id === p.id);
  const draft = draftRow ? pageFormSchema.safeParse(draftRow.data) : null;
  const toEditor = (b: { id: string; type: string; visible: boolean; props: Record<string, unknown> }) => ({
    id: b.id,
    type: b.type as SectionValue["type"],
    visible: b.visible,
    props: structuredClone(b.props),
  });
  if (draft?.success) {
    return {
      id: p.id,
      isSystem: p.is_system,
      status: p.status,
      path: publicPathForPage(p.slug),
      hasDraft: true,
      values: { ...draft.data, slug: p.is_system ? p.slug : draft.data.slug, blocks: draft.data.blocks.map(toEditor) },
    };
  }
  return {
    id: p.id,
    isSystem: p.is_system,
    status: p.status,
    path: publicPathForPage(p.slug),
    hasDraft: false,
    values: {
      title: p.title,
      slug: p.slug,
      seo_title: p.seo_title ?? "",
      seo_description: p.seo_description ?? "",
      og_image_id: p.og_image_id,
      // Sections of types that no longer exist (logo_strip) are left out of the editor.
      blocks: p.content.blocks
        .filter((b) => (SECTION_TYPES as string[]).includes(b.type))
        .map((b) => ({ id: b.id, type: b.type as SectionValue["type"], visible: b.visible, props: structuredClone(b.props) })),
    },
  };
}

export const EMPTY_PAGE_VALUES: PageFormValues = {
  title: "",
  slug: "",
  seo_title: "",
  seo_description: "",
  og_image_id: null,
  blocks: [],
};

export async function getTakenPageSlugs(): Promise<{ id: string; slug: string }[]> {
  const d = await getAdminData();
  return d.pages.map((p) => ({ id: p.id, slug: p.slug }));
}

export interface SectionChoices {
  categories: { id: string; name: string; parentName: string | null }[];
  collections: { id: string; name: string }[];
  products: { id: string; name: string }[];
  images: ImageData[];
}

/** Lists the section editor chooses from (categories, collections, products, pictures). */
export async function getSectionChoices(): Promise<SectionChoices> {
  const d = await getAdminData();
  const { categories, collections, images } = await getProductFormChoices();
  return {
    categories,
    collections,
    images,
    products: [...d.products].sort((a, b) => a.name.localeCompare(b.name)).map((p) => ({ id: p.id, name: p.name })),
  };
}

/* ------------------------------------------------------------------ */
/* Redirects                                                           */
/* ------------------------------------------------------------------ */

export interface AdminRedirect {
  id: string;
  fromPath: string;
  toPath: string;
  statusCode: 301 | 302 | 307 | 308;
}

export async function getAdminRedirects(): Promise<AdminRedirect[]> {
  const d = await getAdminData();
  return [...d.redirects]
    .sort((a, b) => a.from_path.localeCompare(b.from_path))
    .map((r) => ({ id: r.id, fromPath: r.from_path, toPath: r.to_path, statusCode: r.status_code }));
}

/* ------------------------------------------------------------------ */
/* Site settings                                                       */
/* ------------------------------------------------------------------ */

/** Settings for the admin form (Phase 4: the draft if there is one, else the live settings). */
export async function getAdminSettings(): Promise<SiteSettingsFormValues> {
  const d = await getAdminData();
  // Unpublished changes first, so the form shows what was last saved.
  const draft = d.settingsDraft ? siteSettingsSchema.safeParse(d.settingsDraft.data) : null;
  if (draft?.success) return structuredClone(draft.data);
  return structuredClone(siteSettingsSchema.parse(d.settings?.data ?? {}));
}

/* ------------------------------------------------------------------ */
/* Menus                                                               */
/* ------------------------------------------------------------------ */

export interface AdminMenuListItem {
  id: string;
  key: string;
  name: string;
  items: number;
}

export async function getAdminMenus(): Promise<AdminMenuListItem[]> {
  const d = await getAdminData();
  return d.menus.map((m) => ({ id: m.id, key: m.key, name: m.name, items: d.menuItems.filter((i) => i.menu_id === m.id).length }));
}

export async function getAdminMenu(key: string): Promise<{ id: string; key: string; name: string; items: MenuFormItem[] } | null> {
  const d = await getAdminData();
  const menu = d.menus.find((m) => m.key === key);
  if (!menu) return null;
  const rows = d.menuItems.filter((i) => i.menu_id === menu.id).sort((a, b) => a.position - b.position);
  const build = (parentId: string | null): MenuFormItem[] =>
    rows
      .filter((r) => r.parent_id === parentId)
      .map((r) => ({
        id: r.id,
        label: r.label,
        description: r.description ?? "",
        link_type: r.link_type as MenuLinkType,
        url: r.url ?? "",
        page_id: r.page_id,
        category_id: r.category_id,
        tag_id: r.tag_id,
        product_id: r.product_id,
        image_id: r.image_id,
        icon: r.icon ?? "",
        open_in_new_tab: r.open_in_new_tab,
        is_visible: r.is_visible,
        children: build(r.id),
      }));
  return { id: menu.id, key: menu.key, name: menu.name, items: build(null) };
}

export interface MenuChoices extends SectionChoices {
  pages: { id: string; title: string }[];
}

export async function getMenuChoices(): Promise<MenuChoices> {
  const d = await getAdminData();
  const base = await getSectionChoices();
  return { ...base, pages: d.pages.map((p) => ({ id: p.id, title: p.title })) };
}

/* ------------------------------------------------------------------ */
/* Enquiries                                                           */
/* ------------------------------------------------------------------ */

const profileName = (d: AdminData, id: string | null) => d.profiles.find((p) => p.id === id)?.full_name ?? null;

export interface AdminEnquiryListItem {
  id: string;
  reference: string;
  name: string;
  email: string;
  company: string | null;
  status: EnquiryStatus;
  createdAt: string;
  products: number;
  preview: string;
  assignedName: string | null;
}

export async function getAdminEnquiries(filters: { status?: string; q?: string } = {}): Promise<AdminEnquiryListItem[]> {
  const d = await getAdminData();
  const q = filters.q?.trim().toLowerCase() ?? "";
  return d.enquiries
    .filter((e) => (filters.status ? e.status === filters.status : e.status !== "spam"))
    .filter((e) => !q || [e.reference, e.name, e.email, e.company ?? "", e.message].some((v) => v.toLowerCase().includes(q)))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((e) => ({
      id: e.id,
      reference: e.reference,
      name: e.name,
      email: e.email,
      company: e.company,
      status: e.status,
      createdAt: e.created_at,
      products: d.enquiryItems.filter((i) => i.enquiry_id === e.id).length,
      preview: e.message.replace(/\s+/g, " ").slice(0, 140),
      assignedName: profileName(d, e.assigned_to),
    }));
}

export async function getEnquiryStatusCounts(): Promise<Record<EnquiryStatus, number>> {
  const d = await getAdminData();
  const counts = { new: 0, in_progress: 0, quoted: 0, won: 0, closed: 0, spam: 0 };
  for (const e of d.enquiries) counts[e.status] += 1;
  return counts;
}

export interface AdminEnquiry {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  message: string;
  budget: string | null;
  deadline: string | null;
  sourcePath: string | null;
  status: EnquiryStatus;
  assignedTo: string | null;
  internalNotes: string;
  createdAt: string;
  items: { id: string; productName: string; productId: string | null; quantity: number; notes: string | null }[];
}

export async function getAdminEnquiry(id: string): Promise<AdminEnquiry | null> {
  const d = await getAdminData();
  const e = d.enquiries.find((x) => x.id === id);
  if (!e) return null;
  return {
    id: e.id,
    reference: e.reference,
    name: e.name,
    email: e.email,
    phone: e.phone,
    company: e.company,
    message: e.message,
    budget: e.budget,
    deadline: e.deadline,
    sourcePath: e.source_path,
    status: e.status,
    assignedTo: e.assigned_to,
    internalNotes: e.internal_notes,
    createdAt: e.created_at,
    items: d.enquiryItems
      .filter((i) => i.enquiry_id === e.id)
      .map((i) => ({ id: i.id, productName: i.product_name, productId: i.product_id, quantity: i.quantity, notes: i.notes })),
  };
}

export async function enquiryExists(id: string): Promise<boolean> {
  const d = await getAdminData();
  return d.enquiries.some((e) => e.id === id);
}

/** Active admins and owners, who can be put in charge of an enquiry. */
export async function getEnquiryAssignees(): Promise<{ id: string; name: string }[]> {
  const d = await getAdminData();
  return d.profiles.filter((p) => p.is_active && p.role !== "editor").map((p) => ({ id: p.id, name: p.full_name }));
}

/* ------------------------------------------------------------------ */
/* Users & roles                                                       */
/* ------------------------------------------------------------------ */

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: AppRole;
  isActive: boolean;
}

export async function getAdminUsers(): Promise<AdminUser[]> {
  const d = await getAdminData();
  return d.profiles.map((p) => ({ id: p.id, email: p.email, name: p.full_name, role: p.role, isActive: p.is_active }));
}

export async function getAdminUser(id: string): Promise<AdminUser | null> {
  return (await getAdminUsers()).find((u) => u.id === id) ?? null;
}

/* ------------------------------------------------------------------ */
/* Activity log                                                        */
/* ------------------------------------------------------------------ */

export interface ActivityEntry {
  id: number;
  at: string;
  who: string;
  /** e.g. "published the page" */
  what: string;
  label: string | null;
  /** Plain text after the label, e.g. " to Admin". */
  suffix: string;
  href: string | null;
}

const ACTION_WORDS: Record<string, string> = {
  publish: "published",
  update: "changed",
  create: "added",
  delete: "deleted",
  invite: "invited",
  change_role: "changed the role of",
  deactivate: "deactivated",
  activate: "activated",
};
const ENTITY_WORDS: Record<string, string> = {
  product: "the product",
  page: "the page",
  category: "the category",
  collection: "the collection",
  media: "the picture",
  menu: "the menu",
  settings: "",
  redirect: "a redirect",
  enquiry: "the enquiry",
  user: "",
};

function activityHref(type: string, id: string | null): string | null {
  if (type === "settings") return "/admin/settings";
  if (!id) return null;
  switch (type) {
    case "product":
      return `/admin/products/${id}`;
    case "page":
      return `/admin/pages/${id}`;
    case "category":
      return `/admin/categories/${id}`;
    case "collection":
      return `/admin/collections/${id}`;
    case "media":
      return `/admin/media/${id}`;
    case "enquiry":
      return `/admin/enquiries/${id}`;
    default:
      return null;
  }
}

export async function getActivity(): Promise<ActivityEntry[]> {
  const d = await getAdminData();
  return [...d.activity]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((a) => {
      const label = typeof a.details.label === "string" ? a.details.label : null;
      const role = typeof a.details.role === "string" && a.details.role in ROLE_LABELS ? ` to ${ROLE_LABELS[a.details.role as AppRole]}` : "";
      const entity = ENTITY_WORDS[a.entity_type] ?? a.entity_type;
      return {
        id: a.id,
        at: a.created_at,
        who: profileName(d, a.actor_id) ?? "Someone (account removed)",
        what: [ACTION_WORDS[a.action] ?? a.action, entity].filter(Boolean).join(" "),
        label: a.entity_type === "settings" ? "the site settings" : label,
        suffix: role,
        href: activityHref(a.entity_type, a.entity_id),
      };
    });
}

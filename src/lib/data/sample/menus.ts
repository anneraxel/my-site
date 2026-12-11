/**
 * SAMPLE DATA — rows for public.menus and public.menu_items.
 * Header: "All Products" mega-menu (categories > subcategories),
 * "Collections" dropdown, About Us, Contact.
 * Footer: each top-level item is a column heading; its children are links.
 */
import type { MenuItemRow, MenuRow } from "@/lib/types";
import { sampleId, SAMPLE_TIME } from "./ids";
import { sampleCategories, sampleTags } from "./catalog";
import { samplePageId } from "./pages";

export const sampleMenus: MenuRow[] = [
  { id: sampleId("f1", 1), key: "header", name: "Main navigation", created_at: SAMPLE_TIME, updated_at: SAMPLE_TIME },
  { id: sampleId("f1", 2), key: "footer", name: "Footer links", created_at: SAMPLE_TIME, updated_at: SAMPLE_TIME },
];

const HEADER = sampleMenus[0].id;
const FOOTER = sampleMenus[1].id;

let itemCount = 0;
type Link =
  | { link_type: "url"; url: string }
  | { link_type: "page"; page_id: string }
  | { link_type: "category"; category_id: string }
  | { link_type: "tag"; tag_id: string }
  | { link_type: "none" };

function item(
  menu_id: string,
  parent_id: string | null,
  label: string,
  link: Link,
  position: number,
  description: string | null = null,
): MenuItemRow {
  itemCount += 1;
  return {
    id: sampleId("f2", itemCount),
    menu_id,
    parent_id,
    label,
    description,
    link_type: link.link_type,
    url: link.link_type === "url" ? link.url : null,
    page_id: link.link_type === "page" ? link.page_id : null,
    category_id: link.link_type === "category" ? link.category_id : null,
    tag_id: link.link_type === "tag" ? link.tag_id : null,
    product_id: null,
    image_id: null,
    open_in_new_tab: false,
    is_visible: true,
    position,
    created_at: SAMPLE_TIME,
    updated_at: SAMPLE_TIME,
  };
}

const topCategories = sampleCategories.filter((c) => c.parent_id === null);
const childrenOf = (id: string) => sampleCategories.filter((c) => c.parent_id === id);

function buildMenus(): MenuItemRow[] {
  const rows: MenuItemRow[] = [];

  // ---- Header ----
  const allProducts = item(
    HEADER,
    null,
    "All Products",
    { link_type: "url", url: "/products" },
    0,
    "Not sure what you need? Browse the full range or send us your idea and we'll suggest the best options.",
  );
  rows.push(allProducts);
  topCategories.forEach((cat, i) => {
    const catItem = item(HEADER, allProducts.id, cat.name, { link_type: "category", category_id: cat.id }, i);
    rows.push(catItem);
    childrenOf(cat.id).forEach((sub, j) =>
      rows.push(item(HEADER, catItem.id, sub.name, { link_type: "category", category_id: sub.id }, j)),
    );
  });

  const collections = item(HEADER, null, "Collections", { link_type: "none" }, 1);
  rows.push(collections);
  sampleTags.forEach((t, i) =>
    rows.push(item(HEADER, collections.id, t.name, { link_type: "tag", tag_id: t.id }, i, t.description)),
  );

  rows.push(item(HEADER, null, "About Us", { link_type: "page", page_id: samplePageId("about-us") }, 2));
  rows.push(item(HEADER, null, "Contact", { link_type: "page", page_id: samplePageId("contact") }, 3));

  // ---- Footer ----
  const shop = item(FOOTER, null, "Shop", { link_type: "none" }, 0);
  rows.push(shop);
  topCategories.forEach((cat, i) =>
    rows.push(item(FOOTER, shop.id, cat.name, { link_type: "category", category_id: cat.id }, i)),
  );

  const footerCollections = item(FOOTER, null, "Collections", { link_type: "none" }, 1);
  rows.push(footerCollections);
  sampleTags.forEach((t, i) =>
    rows.push(item(FOOTER, footerCollections.id, t.name, { link_type: "tag", tag_id: t.id }, i)),
  );

  const company = item(FOOTER, null, "Company", { link_type: "none" }, 2);
  rows.push(company);
  rows.push(item(FOOTER, company.id, "About Us", { link_type: "page", page_id: samplePageId("about-us") }, 0));
  rows.push(item(FOOTER, company.id, "Contact Us", { link_type: "page", page_id: samplePageId("contact") }, 1));
  rows.push(item(FOOTER, company.id, "My Enquiry List", { link_type: "url", url: "/enquiry" }, 2));

  return rows;
}

export const sampleMenuItems: MenuItemRow[] = buildMenus();

/**
 * SAMPLE DATA — rows for public.menus and public.menu_items.
 *
 * Header (layout Rachelle chose, modelled on the reference site):
 *   level 1 = header link, or drop-down trigger
 *   level 2 = groups inside the drop-down
 *   level 3 = links. A group whose links have images shows picture cards;
 *             other groups show icon lists with the group name as heading.
 *   The level-1 description + link fill the drop-down's bottom bar.
 * Footer: each top-level item is a column heading; its children are links.
 * Sidebar (homepage): each top-level item is a card heading; its children are
 *   links, and their children fold out as sub-links.
 */
import type { MenuItemRow, MenuRow } from "@/lib/types";
import { sampleId, SAMPLE_TIME } from "./ids";
import { sampleCategoryId, sampleTagId } from "./catalog";
import { samplePageId } from "./pages";
import { sampleMediaId } from "./media";

export const sampleMenus: MenuRow[] = [
  { id: sampleId("f1", 1), key: "header", name: "Main navigation", created_at: SAMPLE_TIME, updated_at: SAMPLE_TIME },
  { id: sampleId("f1", 2), key: "footer", name: "Footer links", created_at: SAMPLE_TIME, updated_at: SAMPLE_TIME },
  { id: sampleId("f1", 3), key: "sidebar", name: "Homepage sidebar", created_at: SAMPLE_TIME, updated_at: SAMPLE_TIME },
];

const HEADER = sampleMenus[0].id;
const FOOTER = sampleMenus[1].id;
const SIDEBAR = sampleMenus[2].id;

type Link =
  | { link_type: "url"; url: string }
  | { link_type: "page"; page: string }
  | { link_type: "category"; category: string }
  | { link_type: "tag"; tag: string }
  | { link_type: "none" };

interface ItemInput {
  label: string;
  link: Link;
  description?: string;
  icon?: string;
  image?: string; // media storage path
  children?: ItemInput[];
}

const url = (u: string): Link => ({ link_type: "url", url: u });
const page = (slug: string): Link => ({ link_type: "page", page: slug });
const category = (slug: string): Link => ({ link_type: "category", category: slug });
const tag = (slug: string): Link => ({ link_type: "tag", tag: slug });
const none: Link = { link_type: "none" };

let itemCount = 0;

function flatten(menu_id: string, items: ItemInput[], parent_id: string | null, rows: MenuItemRow[]) {
  items.forEach((input, position) => {
    itemCount += 1;
    const { link } = input;
    const row: MenuItemRow = {
      id: sampleId("f2", itemCount),
      menu_id,
      parent_id,
      label: input.label,
      description: input.description ?? null,
      link_type: link.link_type,
      url: link.link_type === "url" ? link.url : null,
      page_id: link.link_type === "page" ? samplePageId(link.page) : null,
      category_id: link.link_type === "category" ? sampleCategoryId(link.category) : null,
      tag_id: link.link_type === "tag" ? sampleTagId(link.tag) : null,
      product_id: null,
      image_id: input.image ? sampleMediaId(input.image) : null,
      icon: input.icon ?? null,
      open_in_new_tab: false,
      is_visible: true,
      position,
      created_at: SAMPLE_TIME,
      updated_at: SAMPLE_TIME,
    };
    rows.push(row);
    if (input.children) flatten(menu_id, input.children, row.id, rows);
  });
}

const header: ItemInput[] = [
  {
    label: "All Products",
    link: url("/products"),
    description: "Not sure where to start? Browse our full range.",
    children: [
      {
        label: "Featured",
        link: none,
        children: [
          {
            label: "T-Shirts, Polos & Hoodies",
            link: category("apparel"),
            icon: "shirt",
            image: "menu/apparel-card.svg",
            description: "Great for teams, schools and events, with quick turnaround.",
          },
          {
            label: "Premium Boxes & Packaging",
            link: category("packaging"),
            icon: "package",
            image: "menu/packaging-card.webp",
            description: "Custom boxes and bags that make your brand stand out.",
          },
        ],
      },
      {
        label: "Shop by category",
        link: none,
        children: [
          { label: "Apparel", link: category("apparel"), icon: "shirt" },
          { label: "Stickers & Labels", link: category("stickers-labels"), icon: "sticker" },
          { label: "Corporate Gifts", link: category("corporate-gifts"), icon: "gift" },
          { label: "Packaging", link: category("packaging"), icon: "package" },
        ],
      },
      {
        label: "Shop by collection",
        link: none,
        children: [
          { label: "Best Sellers", link: tag("best-sellers"), icon: "trophy" },
          { label: "New Arrivals", link: tag("new-arrivals"), icon: "sparkles" },
          { label: "Eco-Friendly", link: tag("eco-friendly"), icon: "leaf" },
          { label: "Event Giveaways", link: tag("event-giveaways"), icon: "tag" },
        ],
      },
    ],
  },
  {
    label: "Explore",
    link: none,
    children: [
      {
        label: "Featured",
        link: none,
        children: [
          {
            label: "Shop by Budget",
            link: url("/products?sort=price_asc"),
            image: "menu/budget-card.svg",
            description: "Sort the range by price to find options that fit your budget.",
          },
          {
            label: "Recent Projects",
            link: page("recent-projects"),
            image: "menu/projects-card.svg",
            description: "Get ideas from custom work we've made for other brands.",
          },
        ],
      },
      {
        label: "Resources & support",
        link: none,
        children: [
          { label: "Printing Services", link: page("printing-services"), icon: "printer", description: "The printing and finishing we offer" },
          { label: "How to Order", link: page("how-to-order"), icon: "help", description: "From idea to delivery in simple steps" },
          { label: "FAQs", link: page("faqs"), icon: "book", description: "Quick answers to common questions" },
          { label: "Customer Reviews", link: page("reviews"), icon: "star", description: "What our customers say about us" },
          { label: "About Us", link: page("about-us"), icon: "heart", description: "The team behind VMOM" },
        ],
      },
    ],
  },
  { label: "Contact", link: page("contact") },
];

const footer: ItemInput[] = [
  {
    label: "Shop",
    link: none,
    children: [
      { label: "Apparel", link: category("apparel") },
      { label: "Stickers & Labels", link: category("stickers-labels") },
      { label: "Corporate Gifts", link: category("corporate-gifts") },
      { label: "Packaging", link: category("packaging") },
    ],
  },
  {
    label: "Collections",
    link: none,
    children: [
      { label: "Best Sellers", link: tag("best-sellers") },
      { label: "New Arrivals", link: tag("new-arrivals") },
      { label: "Eco-Friendly", link: tag("eco-friendly") },
      { label: "Event Giveaways", link: tag("event-giveaways") },
    ],
  },
  {
    label: "Company",
    link: none,
    children: [
      { label: "About Us", link: page("about-us") },
      { label: "How to Order", link: page("how-to-order") },
      { label: "FAQs", link: page("faqs") },
      { label: "Customer Reviews", link: page("reviews") },
      { label: "Contact Us", link: page("contact") },
      { label: "My Enquiry List", link: url("/enquiry") },
    ],
  },
];

const sub = (items: [string, string][]): ItemInput[] =>
  items.map(([label, slug]) => ({ label, link: category(slug) }));

const sidebar: ItemInput[] = [
  {
    label: "Browse products",
    link: none,
    icon: "shirt",
    children: [
      { label: "Best Sellers", link: tag("best-sellers"), icon: "trophy" },
      { label: "New Arrivals", link: tag("new-arrivals"), icon: "sparkles" },
      {
        label: "Apparel",
        link: category("apparel"),
        icon: "shirt",
        children: sub([
          ["T-Shirts", "t-shirts"],
          ["Polo Shirts", "polo-shirts"],
          ["Hoodies", "hoodies"],
          ["Long-Sleeve Tees", "long-sleeve-tees"],
          ["Jackets & Outerwear", "jackets-outerwear"],
        ]),
      },
      {
        label: "Stickers & Labels",
        link: category("stickers-labels"),
        icon: "sticker",
        children: sub([
          ["Die-Cut Stickers", "die-cut-stickers"],
          ["Kiss-Cut Stickers", "kiss-cut-stickers"],
          ["Sticker Sheets", "sticker-sheets"],
          ["Vinyl Stickers", "vinyl-stickers"],
          ["Transparent Stickers", "transparent-stickers"],
          ["Product Labels", "product-labels"],
          ["Roll Labels", "roll-labels"],
        ]),
      },
      {
        label: "Packaging",
        link: category("packaging"),
        icon: "package",
        children: sub([
          ["Mailer Boxes", "mailer-boxes"],
          ["Rigid Gift Boxes", "rigid-gift-boxes"],
          ["Magnetic Closure Boxes", "magnetic-closure-boxes"],
          ["Folding Carton Boxes", "folding-carton-boxes"],
          ["Paper Bags", "paper-bags"],
        ]),
      },
      { label: "Shop by Budget", link: url("/products?sort=price_asc"), icon: "wallet" },
    ],
  },
  {
    label: "Corporate gifts",
    link: none,
    icon: "gift",
    children: [
      {
        label: "Corporate Gifts",
        link: category("corporate-gifts"),
        icon: "gift",
        children: sub([
          ["Drinkware", "drinkware"],
          ["Tote Bags", "tote-bags"],
          ["Notebooks & Stationery", "notebooks-stationery"],
          ["Lanyards", "lanyards"],
          ["Umbrellas", "umbrellas"],
        ]),
      },
      { label: "Drinkware", link: category("drinkware"), icon: "cup" },
      { label: "Tote Bags", link: category("tote-bags"), icon: "bag" },
      { label: "Notebooks & Stationery", link: category("notebooks-stationery"), icon: "book" },
      { label: "Lanyards", link: category("lanyards"), icon: "tag" },
      { label: "Eco-Friendly Gifts", link: tag("eco-friendly"), icon: "leaf" },
      { label: "Event Giveaways", link: tag("event-giveaways"), icon: "star" },
    ],
  },
];

function buildMenus(): MenuItemRow[] {
  const rows: MenuItemRow[] = [];
  flatten(HEADER, header, null, rows);
  flatten(FOOTER, footer, null, rows);
  flatten(SIDEBAR, sidebar, null, rows);
  return rows;
}

export const sampleMenuItems: MenuItemRow[] = buildMenus();

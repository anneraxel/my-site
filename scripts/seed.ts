/**
 * Copies the starting content (the sample rows in src/lib/data/sample and
 * the pictures in public/media) into the Supabase database and the "media"
 * storage bucket.
 *
 * Run it once, from the project folder:   npm run seed
 *
 * Safety: it stops without changing anything if the database already has
 * products or menu links, so it can never overwrite real work.
 *
 * Uses SUPABASE_SECRET_KEY from .env.local. This file runs only on your own
 * computer; it is never part of the website.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { MenuItemRow } from "@/lib/types";
import {
  sampleMedia,
  sampleSiteSettings,
  sampleCategories,
  sampleTags,
  samplePages,
  sampleMenus,
  sampleMenuItems,
  sampleProducts,
  sampleProductCategories,
  sampleProductTags,
  sampleProductImages,
  sampleProductSpecs,
  sampleProductPriceOptions,
  sampleRedirects,
} from "@/lib/data/sample";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local");
  process.exit(1);
}

const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

function stop(step: string, message: string): never {
  console.error(`\n✗ ${step} failed: ${message}`);
  console.error("Nothing after this step was copied. Send this message to Claude.");
  process.exit(1);
}

async function insert(table: string, rows: object[]) {
  if (rows.length === 0) return;
  // Insert in chunks so a big table doesn't hit request size limits.
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await db.from(table).insert(rows.slice(i, i + 200));
    if (error) stop(table, error.message);
  }
  console.log(`✓ ${table}: ${rows.length}`);
}

async function count(table: string) {
  const { count: n, error } = await db.from(table).select("*", { count: "exact", head: true });
  if (error) stop(`checking ${table}`, error.message);
  return n ?? 0;
}

/** Parents before children (menus can be three levels deep). */
function byDepth(items: MenuItemRow[]): MenuItemRow[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  const depth = (i: MenuItemRow): number => (i.parent_id ? 1 + depth(byId.get(i.parent_id)!) : 0);
  return [...items].sort((a, b) => depth(a) - depth(b));
}

async function main() {
  // 1. Safety check
  if ((await count("products")) > 0 || (await count("menu_items")) > 0) {
    console.log("The database already has content, so nothing was copied (this protects your work).");
    return;
  }

  // 2. Pictures -> storage bucket, at the same paths as in public/media
  for (const m of sampleMedia) {
    const file = await readFile(join("public", "media", ...m.storage_path.split("/"))).catch(() => null);
    if (!file) stop("pictures", `file public/media/${m.storage_path} is missing`);
    const { error } = await db.storage
      .from("media")
      .upload(m.storage_path, file, { contentType: m.mime_type, upsert: true, cacheControl: "31536000" });
    if (error) stop("pictures", `${m.storage_path}: ${error.message}`);
  }
  console.log(`✓ pictures uploaded: ${sampleMedia.length}`);
  await insert("media", sampleMedia);

  // 3. Site settings (the row already exists)
  {
    const { error } = await db
      .from("site_settings")
      .update({ data: sampleSiteSettings.data, published_at: new Date().toISOString() })
      .eq("id", 1);
    if (error) stop("site_settings", error.message);
    console.log("✓ site_settings");
  }

  // 4. Catalogue
  await insert("categories", sampleCategories.filter((c) => !c.parent_id));
  await insert("categories", sampleCategories.filter((c) => c.parent_id));
  await insert("tags", sampleTags);
  await insert("products", sampleProducts);
  await insert("product_categories", sampleProductCategories);
  await insert("product_tags", sampleProductTags);
  await insert("product_images", sampleProductImages);
  await insert("product_specs", sampleProductSpecs);
  await insert("product_price_options", sampleProductPriceOptions);

  // 5. Pages and menus: replace the empty starter rows made by the setup file
  {
    const slugs = samplePages.map((p) => p.slug);
    const { error } = await db.from("pages").delete().in("slug", slugs);
    if (error) stop("pages (clearing starter rows)", error.message);
  }
  await insert("pages", samplePages);
  {
    const keys = sampleMenus.map((m) => m.key);
    const { error } = await db.from("menus").delete().in("key", keys);
    if (error) stop("menus (clearing starter rows)", error.message);
  }
  await insert("menus", sampleMenus);
  await insert("menu_items", byDepth(sampleMenuItems));

  // 6. Redirects
  await insert("redirects", sampleRedirects);

  console.log("\nAll starting content was copied to Supabase.");
}

main().catch((e) => stop("seed", e instanceof Error ? e.message : String(e)));

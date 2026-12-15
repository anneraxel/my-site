import type { Metadata } from "next";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { getImageChoices, getParentCategoryChoices, getTakenSlugs } from "@/lib/data/admin";
import { CatalogItemEditor } from "@/components/admin/catalog-item-editor";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Add category" };

export default async function NewCategoryPage() {
  const [session, parents, images, takenSlugs] = await Promise.all([
    requireRole("editor"),
    getParentCategoryChoices(),
    getImageChoices(),
    getTakenSlugs("category"),
  ]);
  return (
    <CatalogItemEditor
      kind="category"
      id={null}
      initial={{ name: "", slug: "", description: "", parent_id: null, image_id: null, is_visible: true, seo_title: "", seo_description: "" }}
      parents={parents}
      hasChildren={false}
      images={images}
      takenSlugs={takenSlugs}
      canDelete={roleAtLeast(session.role, "admin")}
    />
  );
}

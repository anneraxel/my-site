import type { Metadata } from "next";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { getTakenSlugs } from "@/lib/data/admin";
import { CatalogItemEditor } from "@/components/admin/catalog-item-editor";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Add collection" };

export default async function NewCollectionPage() {
  const [session, takenSlugs] = await Promise.all([requireRole("editor"), getTakenSlugs("collection")]);
  return (
    <CatalogItemEditor
      kind="collection"
      id={null}
      initial={{ name: "", slug: "", description: "", layout: "grid", is_visible: true, seo_title: "", seo_description: "" }}
      takenSlugs={takenSlugs}
      canDelete={roleAtLeast(session.role, "admin")}
    />
  );
}

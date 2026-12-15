import type { Metadata } from "next";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { getAdminCollections } from "@/lib/data/admin";
import { AdminPageHeader } from "@/components/admin/page-header";
import { CatalogSortableList } from "@/components/admin/catalog-sortable-list";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Collections" };

/** /admin/collections: product groups such as Best Sellers and New Arrivals. */
export default async function AdminCollectionsPage() {
  const [session, collections] = await Promise.all([requireRole("editor"), getAdminCollections()]);
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Collections"
        description="Groups of products from any category, like Best Sellers or New Arrivals. Add products to a collection from the product screen."
        addHref="/admin/collections/new"
        addLabel="Add collection"
      />
      <CatalogSortableList
        kind="collection"
        rows={collections.map((c) => ({
          id: c.id,
          name: c.name,
          meta: `/collections/${c.slug} · ${c.products} ${c.products === 1 ? "product" : "products"} · ${c.layout === "ranked" ? "Numbered ranking" : "Grid"}`,
          isVisible: c.isVisible,
        }))}
        canDelete={roleAtLeast(session.role, "admin")}
        deleteNote="The products stay; they are only taken out of this collection."
        emptyText="No collections yet."
      />
    </div>
  );
}

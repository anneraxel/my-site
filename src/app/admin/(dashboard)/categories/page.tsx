import type { Metadata } from "next";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { getAdminCategories, type AdminCategoryItem } from "@/lib/data/admin";
import { AdminPageHeader } from "@/components/admin/page-header";
import { CatalogSortableList, type SortableRow } from "@/components/admin/catalog-sortable-list";

export const metadata: Metadata = { title: "Categories" };

function toRow(c: AdminCategoryItem): SortableRow {
  return {
    id: c.id,
    name: c.name,
    meta: `/category/${c.slug} · ${c.products} ${c.products === 1 ? "product" : "products"}${c.children.length > 0 ? ` · ${c.children.length} subcategories` : ""}`,
    isVisible: c.isVisible,
    image: c.image,
    children: c.children.map(toRow),
  };
}

/** /admin/categories: main categories with their subcategories, in display order. */
export default async function AdminCategoriesPage() {
  const [session, categories] = await Promise.all([requireRole("editor"), getAdminCategories()]);
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <AdminPageHeader
        title="Categories"
        description="Main categories and their subcategories, in the order shown on the website."
        addHref="/admin/categories/new"
        addLabel="Add category"
      />
      <CatalogSortableList
        kind="category"
        rows={categories.map(toRow)}
        canDelete={roleAtLeast(session.role, "admin")}
        deleteNote="A category can only be deleted when it has no products and no subcategories."
        emptyText="No categories yet."
      />
    </div>
  );
}

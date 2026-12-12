import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { getAdminCategories, type AdminCategoryItem } from "@/lib/data/admin";
import { AdminPageHeader } from "@/components/admin/page-header";
import { CatalogRowActions } from "@/components/admin/catalog-row-actions";

export const metadata: Metadata = { title: "Categories" };

/** /admin/categories: main categories with their subcategories, in display order. */
export default async function AdminCategoriesPage() {
  const [session, categories] = await Promise.all([requireRole("editor"), getAdminCategories()]);
  const canDelete = roleAtLeast(session.role, "admin");

  const row = (c: AdminCategoryItem, i: number, list: AdminCategoryItem[], sub: boolean) => (
    <li key={c.id} className={sub ? "border-t border-line" : ""}>
      <div className={`flex flex-wrap items-center gap-3 py-3 pr-4 ${sub ? "pl-12" : "pl-4"}`}>
        <div className="relative size-10 shrink-0 overflow-hidden rounded-full border border-line bg-surface">
          {c.image && <Image src={c.image.src} alt="" fill sizes="40px" unoptimized={c.image.isSvg} className="object-contain p-1" />}
        </div>
        <div className="min-w-40 flex-1">
          <Link href={`/admin/categories/${c.id}`} className={`text-foreground hover:text-primary hover:underline ${sub ? "" : "font-bold"}`}>
            {c.name}
          </Link>
          <p className="text-xs text-muted">
            /category/{c.slug} · {c.products} {c.products === 1 ? "product" : "products"}
            {c.children.length > 0 && ` · ${c.children.length} subcategories`}
            {!c.isVisible && <span className="ml-2 rounded-full bg-surface px-1.5 font-bold">Hidden</span>}
          </p>
        </div>
        <CatalogRowActions
          kind="category"
          id={c.id}
          name={c.name}
          isFirst={i === 0}
          isLast={i === list.length - 1}
          canDelete={canDelete}
          deleteNote="A category can only be deleted when it has no products and no subcategories."
        />
      </div>
      {c.children.length > 0 && <ul>{c.children.map((child, j, all) => row(child, j, all, true))}</ul>}
    </li>
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <AdminPageHeader
        title="Categories"
        description="Main categories and their subcategories. Use the arrows to change the order on the website."
        addHref="/admin/categories/new"
        addLabel="Add category"
      />
      <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-background shadow-sm shadow-black/5">
        {categories.map((c, i, all) => row(c, i, all, false))}
      </ul>
    </div>
  );
}

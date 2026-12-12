import type { Metadata } from "next";
import Link from "next/link";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { getAdminCollections } from "@/lib/data/admin";
import { AdminPageHeader } from "@/components/admin/page-header";
import { CatalogRowActions } from "@/components/admin/catalog-row-actions";

export const metadata: Metadata = { title: "Collections" };

/** /admin/collections: product groups such as Best Sellers and New Arrivals. */
export default async function AdminCollectionsPage() {
  const [session, collections] = await Promise.all([requireRole("editor"), getAdminCollections()]);
  const canDelete = roleAtLeast(session.role, "admin");
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <AdminPageHeader
        title="Collections"
        description="Groups of products from any category, like Best Sellers or New Arrivals. Add products to a collection from the product screen."
        addHref="/admin/collections/new"
        addLabel="Add collection"
      />
      <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-background shadow-sm shadow-black/5">
        {collections.map((c, i) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-40 flex-1">
              <Link href={`/admin/collections/${c.id}`} className="font-bold text-foreground hover:text-primary hover:underline">
                {c.name}
              </Link>
              <p className="text-xs text-muted">
                /collections/{c.slug} · {c.products} {c.products === 1 ? "product" : "products"} ·{" "}
                {c.layout === "ranked" ? "Numbered ranking" : "Grid"}
                {!c.isVisible && <span className="ml-2 rounded-full bg-surface px-1.5 font-bold">Hidden</span>}
              </p>
            </div>
            <CatalogRowActions
              kind="collection"
              id={c.id}
              name={c.name}
              isFirst={i === 0}
              isLast={i === collections.length - 1}
              canDelete={canDelete}
              deleteNote="The products stay; they are only taken out of this collection."
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

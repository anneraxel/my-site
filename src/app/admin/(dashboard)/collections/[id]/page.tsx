import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { getAdminCollection, getTakenSlugs } from "@/lib/data/admin";
import { idSchema } from "@/lib/validation/catalog";
import { CatalogItemEditor } from "@/components/admin/catalog-item-editor";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Edit collection" };

export default function EditCollectionPage(props: PageProps<"/admin/collections/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-line/60" />}>
      <EditCollection params={props.params} />
    </Suspense>
  );
}

async function EditCollection({ params }: Pick<PageProps<"/admin/collections/[id]">, "params">) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [session, collection, takenSlugs] = await Promise.all([requireRole("editor"), getAdminCollection(id), getTakenSlugs("collection")]);
  if (!collection) notFound();
  return (
    <CatalogItemEditor
      key={collection.id}
      kind="collection"
      id={collection.id}
      initial={collection.values}
      takenSlugs={takenSlugs}
      canDelete={roleAtLeast(session.role, "admin")}
    />
  );
}

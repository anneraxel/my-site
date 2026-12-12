import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { getAdminCollection, getTakenSlugs } from "@/lib/data/admin";
import { idSchema } from "@/lib/validation/catalog";
import { CatalogItemEditor } from "@/components/admin/catalog-item-editor";

export const metadata: Metadata = { title: "Edit collection" };

export default function EditCollectionPage(props: PageProps<"/admin/collections/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-4xl animate-pulse rounded-[var(--radius-card)] bg-line/60" />}>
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

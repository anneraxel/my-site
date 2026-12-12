import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { getAdminCategory, getImageChoices, getParentCategoryChoices, getTakenSlugs } from "@/lib/data/admin";
import { idSchema } from "@/lib/validation/catalog";
import { CatalogItemEditor } from "@/components/admin/catalog-item-editor";

export const metadata: Metadata = { title: "Edit category" };

export default function EditCategoryPage(props: PageProps<"/admin/categories/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-4xl animate-pulse rounded-[var(--radius-card)] bg-line/60" />}>
      <EditCategory params={props.params} />
    </Suspense>
  );
}

async function EditCategory({ params }: Pick<PageProps<"/admin/categories/[id]">, "params">) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [session, category, parents, images, takenSlugs] = await Promise.all([
    requireRole("editor"),
    getAdminCategory(id),
    getParentCategoryChoices(),
    getImageChoices(),
    getTakenSlugs("category"),
  ]);
  if (!category) notFound();
  return (
    <CatalogItemEditor
      key={category.id}
      kind="category"
      id={category.id}
      initial={category.values}
      parents={parents}
      hasChildren={category.hasChildren}
      images={images}
      takenSlugs={takenSlugs}
      canDelete={roleAtLeast(session.role, "admin")}
    />
  );
}

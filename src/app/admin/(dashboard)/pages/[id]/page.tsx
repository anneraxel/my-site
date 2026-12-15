import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { getAdminPage, getSectionChoices, getTakenPageSlugs } from "@/lib/data/admin";
import { idSchema } from "@/lib/validation/catalog";
import { PageEditor } from "@/components/admin/page-editor";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Edit page" };

export default function EditPagePage(props: PageProps<"/admin/pages/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-line/60" />}>
      <EditPage params={props.params} />
    </Suspense>
  );
}

async function EditPage({ params }: Pick<PageProps<"/admin/pages/[id]">, "params">) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [session, page, choices, takenSlugs] = await Promise.all([
    requireRole("editor"),
    getAdminPage({ id }),
    getSectionChoices(),
    getTakenPageSlugs(),
  ]);
  if (!page) notFound();
  if (page.values.slug === "home") redirect("/admin/homepage");
  return (
    <PageEditor
      key={page.id}
      id={page.id}
      isSystem={page.isSystem}
      isHome={false}
      status={page.status}
      path={page.path}
      initial={page.values}
      choices={choices}
      takenSlugs={takenSlugs}
      canDelete={roleAtLeast(session.role, "admin")}
      hasDraft={page.hasDraft}
    />
  );
}

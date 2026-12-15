import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getAdminPage, getSectionChoices, getTakenPageSlugs } from "@/lib/data/admin";
import { PageEditor } from "@/components/admin/page-editor";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Homepage" };

/** /admin/homepage: the page with web address "home", in the section editor. */
export default async function AdminHomepagePage() {
  const [, page, choices, takenSlugs] = await Promise.all([
    requireRole("editor"),
    getAdminPage({ slug: "home" }),
    getSectionChoices(),
    getTakenPageSlugs(),
  ]);
  if (!page) notFound();
  return (
    <PageEditor
      id={page.id}
      isSystem
      isHome
      status={page.status}
      path="/"
      initial={page.values}
      choices={choices}
      takenSlugs={takenSlugs}
      canDelete={false}
      hasDraft={page.hasDraft}
    />
  );
}

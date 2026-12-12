import type { Metadata } from "next";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { EMPTY_PAGE_VALUES, getSectionChoices, getTakenPageSlugs } from "@/lib/data/admin";
import { PageEditor } from "@/components/admin/page-editor";

export const metadata: Metadata = { title: "Add page" };

export default async function NewPagePage() {
  const [session, choices, takenSlugs] = await Promise.all([requireRole("editor"), getSectionChoices(), getTakenPageSlugs()]);
  return (
    <PageEditor
      id={null}
      isSystem={false}
      isHome={false}
      status={null}
      path={null}
      initial={EMPTY_PAGE_VALUES}
      choices={choices}
      takenSlugs={takenSlugs}
      canDelete={roleAtLeast(session.role, "admin")}
    />
  );
}

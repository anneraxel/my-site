import type { Metadata } from "next";
import Link from "next/link";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { getAdminPages } from "@/lib/data/admin";
import { AdminPageHeader } from "@/components/admin/page-header";
import { PageRowActions } from "@/components/admin/page-row-actions";
import { StatusBadge } from "@/components/admin/status-badge";

export const metadata: Metadata = { title: "Pages" };

/** /admin/pages: every page of the website (About Us, FAQs, Contact …). */
export default async function AdminPagesPage() {
  const [session, pages] = await Promise.all([requireRole("editor"), getAdminPages()]);
  const canDelete = roleAtLeast(session.role, "admin");
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <AdminPageHeader
        title="Pages"
        description="Information pages like About Us and FAQs, built from sections. Built-in pages can be edited but not deleted."
        addHref="/admin/pages/new"
        addLabel="Add page"
      />
      <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-background shadow-sm shadow-black/5">
        {pages.map((p) => {
          const editHref = p.slug === "home" ? "/admin/homepage" : `/admin/pages/${p.id}`;
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-40 flex-1">
                <Link href={editHref} className="font-bold text-foreground hover:text-primary hover:underline">
                  {p.title}
                </Link>
                <p className="text-xs text-muted">
                  {p.path} · {p.sections} {p.sections === 1 ? "section" : "sections"}
                  {p.hiddenSections > 0 && ` (${p.hiddenSections} hidden)`}
                  {p.isSystem && <span className="ml-2 rounded-full bg-surface px-1.5 font-bold">Built-in</span>}
                </p>
              </div>
              <StatusBadge status={p.status} />
              <PageRowActions id={p.id} title={p.title} editHref={editHref} canDelete={canDelete && !p.isSystem} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

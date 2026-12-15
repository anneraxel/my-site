import type { Metadata } from "next";
import Link from "next/link";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { getAdminPages } from "@/lib/data/admin";
import { AdminPageHeader } from "@/components/admin/page-header";
import { PageRowActions } from "@/components/admin/page-row-actions";
import { StatusBadge } from "@/components/admin/status-badge";
import { adminPanel, adminTable, adminTableWrap } from "@/components/admin/admin-table";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Pages" };

/** /admin/pages: every page of the website (About Us, FAQs, Contact …). */
export default async function AdminPagesPage() {
  const [session, pages] = await Promise.all([requireRole("editor"), getAdminPages()]);
  const canDelete = roleAtLeast(session.role, "admin");
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Pages"
        description="Information pages like About Us and FAQs, built from sections. Built-in pages can be edited but not deleted."
        addHref="/admin/pages/new"
        addLabel="Add page"
      />
      <div className={adminPanel}>
        <div className={adminTableWrap}>
          <table className={`${adminTable.table} min-w-[40rem]`}>
            <thead>
              <tr className={adminTable.headRow}>
                <th scope="col" className={adminTable.th}>Page</th>
                <th scope="col" className={adminTable.th}>Address</th>
                <th scope="col" className={adminTable.th}>Sections</th>
                <th scope="col" className={adminTable.th}>Status</th>
                <th scope="col" className={`${adminTable.th} w-px text-center`}>Action</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((p) => {
                const editHref = p.slug === "home" ? "/admin/homepage" : `/admin/pages/${p.id}`;
                return (
                  <tr key={p.id} className={adminTable.row}>
                    <td className={adminTable.td}>
                      <Link href={editHref} className="font-bold text-foreground hover:text-primary hover:underline">
                        {p.title}
                      </Link>
                      {p.isSystem && <span className="ml-2 rounded-full bg-surface px-1.5 text-xs font-bold text-muted ring-1 ring-line">Built-in</span>}
                    </td>
                    <td className={`${adminTable.td} text-muted`}>{p.path}</td>
                    <td className={`${adminTable.td} text-foreground`}>
                      {p.sections}
                      {p.hiddenSections > 0 && <span className="text-muted"> ({p.hiddenSections} hidden)</span>}
                    </td>
                    <td className={adminTable.td}>
                      <StatusBadge status={p.status} />
                    </td>
                    <td className={adminTable.td}>
                      <PageRowActions id={p.id} title={p.title} editHref={editHref} canDelete={canDelete && !p.isSystem} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

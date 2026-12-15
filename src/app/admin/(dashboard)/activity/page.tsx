import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getActivity } from "@/lib/data/admin";
import { formatDateTime } from "@/lib/format";
import { AdminPageHeader } from "@/components/admin/page-header";
import { adminPanel, adminTable, adminTableWrap } from "@/components/admin/admin-table";
import { SampleNotice } from "@/components/admin/sample-notice";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Activity log" };

/** /admin/activity: who changed what, newest first (admin and owner). */
export default async function AdminActivityPage() {
  const [, entries] = await Promise.all([requireRole("admin"), getActivity()]);
  return (
    <div className="space-y-6">
      <AdminPageHeader title="Activity log" description="Who changed what, newest first." />
      <SampleNotice>these entries are made up. Real changes are recorded automatically once the database is connected (Phase 4).</SampleNotice>
      {entries.length === 0 ? (
        <p className="rounded-[var(--radius-card)] border border-dashed border-line bg-background px-4 py-8 text-center text-sm text-muted">Nothing has been changed yet.</p>
      ) : (
        <div className={adminPanel}>
          <div className={adminTableWrap}>
            <table className={`${adminTable.table} min-w-[36rem]`}>
              <thead>
                <tr className={adminTable.headRow}>
                  <th scope="col" className={`${adminTable.th} w-48`}>When</th>
                  <th scope="col" className={`${adminTable.th} w-48`}>Who</th>
                  <th scope="col" className={adminTable.th}>What changed</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id} className={adminTable.row}>
                    <td className={`${adminTable.td} whitespace-nowrap text-muted`}>
                      <time dateTime={e.at}>{formatDateTime(e.at)}</time>
                    </td>
                    <td className={`${adminTable.td} font-bold text-foreground`}>{e.who}</td>
                    <td className={`${adminTable.td} text-foreground`}>
                      {e.what}
                      {e.label && (
                        <>
                          {" "}
                          {e.href ? (
                            <Link href={e.href} className="font-bold text-primary hover:underline">
                              {e.label}
                            </Link>
                          ) : (
                            <span className="font-bold">{e.label}</span>
                          )}
                        </>
                      )}
                      {e.suffix}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

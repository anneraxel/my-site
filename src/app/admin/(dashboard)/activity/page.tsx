import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getActivity } from "@/lib/data/admin";
import { formatDateTime } from "@/lib/format";
import { AdminPageHeader } from "@/components/admin/page-header";
import { SampleNotice } from "@/components/admin/sample-notice";

export const metadata: Metadata = { title: "Activity log" };

/** /admin/activity: who changed what, newest first (admin and owner). */
export default async function AdminActivityPage() {
  const [, entries] = await Promise.all([requireRole("admin"), getActivity()]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <AdminPageHeader title="Activity log" description="Who changed what, newest first." />
      <SampleNotice>these entries are made up. Real changes are recorded automatically once the database is connected (Phase 4).</SampleNotice>
      {entries.length === 0 ? (
        <p className="rounded-[var(--radius-card)] border border-dashed border-line bg-background px-4 py-8 text-center text-sm text-muted">Nothing has been changed yet.</p>
      ) : (
        <ol className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-background shadow-sm shadow-black/5">
          {entries.map((e) => (
            <li key={e.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <p className="min-w-48 flex-1 text-foreground">
                <span className="font-bold">{e.who}</span> {e.what}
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
              </p>
              <time dateTime={e.at} className="text-xs text-muted">
                {formatDateTime(e.at)}
              </time>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

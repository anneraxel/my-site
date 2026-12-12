import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getAdminEnquiries, getEnquiryStatusCounts } from "@/lib/data/admin";
import { formatDateTime } from "@/lib/format";
import { ENQUIRY_STATUSES, ENQUIRY_STATUS_LABELS } from "@/lib/validation/team";
import { buttonClasses } from "@/components/ui/button";
import { AdminPageHeader } from "@/components/admin/page-header";
import { EnquiryStatusBadge } from "@/components/admin/enquiry-status-badge";
import { SampleNotice } from "@/components/admin/sample-notice";

export const metadata: Metadata = { title: "Enquiries" };

const filtersSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  status: z.enum(ENQUIRY_STATUSES).optional().catch(undefined),
});

/** /admin/enquiries: quote requests and contact messages (admin and owner). */
export default async function AdminEnquiriesPage(props: PageProps<"/admin/enquiries">) {
  await requireRole("admin");
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader title="Enquiries" description="Quote requests from the enquiry list, the Get a Quote form and the Contact page." />
      <SampleNotice>these are made-up enquiries to show how the inbox works. Real enquiries arrive here once the database is connected (Phase 4).</SampleNotice>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-line/60" aria-label="Loading enquiries" />}>
        <Inbox searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Inbox({ searchParams }: Pick<PageProps<"/admin/enquiries">, "searchParams">) {
  const raw = await searchParams;
  const filters = filtersSchema.parse({
    q: typeof raw.q === "string" ? raw.q : "",
    status: typeof raw.status === "string" && raw.status ? raw.status : undefined,
  });
  const [enquiries, counts] = await Promise.all([getAdminEnquiries(filters), getEnquiryStatusCounts()]);
  const tabHref = (status?: string) => {
    const p = new URLSearchParams();
    if (status) p.set("status", status);
    if (filters.q) p.set("q", filters.q);
    const s = p.toString();
    return s ? `/admin/enquiries?${s}` : "/admin/enquiries";
  };
  const tab = (active: boolean) =>
    `whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-bold ${active ? "bg-primary text-on-primary" : "text-primary hover:bg-primary-soft"}`;

  return (
    <div className="rounded-[var(--radius-card)] border border-line bg-background shadow-sm shadow-black/5">
      <div className="space-y-3 border-b border-line p-4">
        <nav aria-label="Filter by status" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
          <Link href={tabHref()} className={tab(!filters.status)} aria-current={!filters.status ? "page" : undefined}>
            All (not spam)
          </Link>
          {ENQUIRY_STATUSES.map((s) => (
            <Link key={s} href={tabHref(s)} className={tab(filters.status === s)} aria-current={filters.status === s ? "page" : undefined}>
              {ENQUIRY_STATUS_LABELS[s]} ({counts[s]})
            </Link>
          ))}
        </nav>
        <Form action="/admin/enquiries" className="flex flex-wrap items-end gap-3" role="search">
          {filters.status && <input type="hidden" name="status" value={filters.status} />}
          <label className="min-w-48 flex-1 text-sm font-bold text-foreground">
            Search
            <input
              type="search"
              name="q"
              defaultValue={filters.q}
              placeholder="Name, email, company, reference or words in the message"
              className="mt-1 h-10 w-full rounded-[var(--radius-control)] border border-line px-3 text-sm font-normal"
            />
          </label>
          <button type="submit" className={buttonClasses("outline", "md")}>
            Search
          </button>
        </Form>
      </div>

      {enquiries.length === 0 ? (
        <p className="px-4 py-12 text-center text-sm text-muted">No enquiries here.</p>
      ) : (
        <ul className="divide-y divide-line">
          {enquiries.map((e) => (
            <li key={e.id}>
              <Link href={`/admin/enquiries/${e.id}`} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-4 py-3 hover:bg-surface/60">
                <div className="min-w-48 flex-1">
                  <p className="font-bold text-foreground">
                    {e.name}
                    {e.company && <span className="font-normal text-muted"> · {e.company}</span>}
                    {e.status === "new" && <span className="ml-2 inline-block size-2 rounded-full bg-sky-500 align-middle" aria-label="New" />}
                  </p>
                  <p className="truncate text-sm text-muted">{e.preview}</p>
                  <p className="text-xs text-muted">
                    {e.reference}
                    {e.products > 0 && ` · ${e.products} ${e.products === 1 ? "product" : "products"}`}
                    {e.assignedName && ` · ${e.assignedName}`}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <EnquiryStatusBadge status={e.status} />
                  <span className="text-xs text-muted">{formatDateTime(e.createdAt)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

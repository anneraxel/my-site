import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getAdminEnquiry, getEnquiryAssignees } from "@/lib/data/admin";
import { telHref, whatsappHref } from "@/lib/contact-links";
import { formatDateTime } from "@/lib/format";
import { idSchema } from "@/lib/validation/catalog";
import { AdminPageHeader } from "@/components/admin/page-header";
import { adminTable } from "@/components/admin/admin-table";
import { Card } from "@/components/admin/form-fields";
import { EnquiryEditor } from "@/components/admin/enquiry-editor";
import { EnquiryStatusBadge } from "@/components/admin/enquiry-status-badge";
import { SampleNotice } from "@/components/admin/sample-notice";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Enquiry" };

export default function EnquiryPage(props: PageProps<"/admin/enquiries/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-line/60" />}>
      <Enquiry params={props.params} />
    </Suspense>
  );
}

async function Enquiry({ params }: Pick<PageProps<"/admin/enquiries/[id]">, "params">) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [, enquiry, assignees] = await Promise.all([requireRole("admin"), getAdminEnquiry(id), getEnquiryAssignees()]);
  if (!enquiry) notFound();
  const phone = enquiry.phone ? telHref(enquiry.phone) : null;
  const whatsapp = enquiry.phone ? whatsappHref(enquiry.phone) : null;
  const link = "font-bold text-primary hover:underline";

  return (
    <div className="space-y-6">
      <AdminPageHeader title={`${enquiry.reference}: ${enquiry.name}`} back={{ href: "/admin/enquiries", label: "All enquiries" }} />
      <SampleNotice>this is a made-up enquiry.</SampleNotice>
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
        <EnquiryStatusBadge status={enquiry.status} />
        <span>Received {formatDateTime(enquiry.createdAt)}</span>
        {enquiry.sourcePath && <span>· sent from {enquiry.sourcePath}</span>}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Card title="Message">
            <p className="whitespace-pre-line text-sm text-foreground">{enquiry.message}</p>
            {(enquiry.budget || enquiry.deadline) && (
              <dl className="grid gap-2 text-sm sm:grid-cols-2">
                {enquiry.budget && (
                  <div>
                    <dt className="font-bold text-foreground">Budget</dt>
                    <dd className="text-muted">{enquiry.budget}</dd>
                  </div>
                )}
                {enquiry.deadline && (
                  <div>
                    <dt className="font-bold text-foreground">Needed by</dt>
                    <dd className="text-muted">{enquiry.deadline}</dd>
                  </div>
                )}
              </dl>
            )}
          </Card>

          <Card title={`Products (${enquiry.items.length})`}>
            {enquiry.items.length === 0 ? (
              <p className="text-sm text-muted">No products: this was a general question or quote request.</p>
            ) : (
              <div className="relative overflow-x-auto">
                <table className={adminTable.table}>
                  <thead>
                    <tr className={adminTable.headRow}>
                      <th scope="col" className={adminTable.th}>Product</th>
                      <th scope="col" className={`${adminTable.th} text-right`}>Quantity</th>
                      <th scope="col" className={adminTable.th}>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enquiry.items.map((i) => (
                      <tr key={i.id} className={adminTable.row}>
                        <td className={`${adminTable.td} font-bold text-foreground`}>
                          {i.productId ? (
                            <Link href={`/admin/products/${i.productId}`} className={link}>
                              {i.productName}
                            </Link>
                          ) : (
                            i.productName
                          )}
                        </td>
                        <td className={`${adminTable.td} text-right`}>{i.quantity.toLocaleString("en-SG")}</td>
                        <td className={`${adminTable.td} text-muted`}>{i.notes ?? ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Customer">
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="font-bold text-foreground">Name</dt>
                <dd className="text-muted">{enquiry.name}</dd>
              </div>
              {enquiry.company && (
                <div>
                  <dt className="font-bold text-foreground">Company</dt>
                  <dd className="text-muted">{enquiry.company}</dd>
                </div>
              )}
              <div>
                <dt className="font-bold text-foreground">Email</dt>
                <dd className="break-all">
                  <a href={`mailto:${enquiry.email}?subject=${encodeURIComponent(`Your enquiry ${enquiry.reference}`)}`} className={link}>
                    {enquiry.email}
                  </a>
                </dd>
              </div>
              {enquiry.phone && (
                <div>
                  <dt className="font-bold text-foreground">Phone</dt>
                  <dd className="flex flex-wrap gap-x-3">
                    {phone ? (
                      <a href={phone} className={link}>
                        {enquiry.phone}
                      </a>
                    ) : (
                      enquiry.phone
                    )}
                    {whatsapp && (
                      <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={link}>
                        WhatsApp
                      </a>
                    )}
                  </dd>
                </div>
              )}
            </dl>
          </Card>
          <EnquiryEditor
            reference={enquiry.reference}
            assignees={assignees}
            initial={{ id: enquiry.id, status: enquiry.status, assigned_to: enquiry.assignedTo, internal_notes: enquiry.internalNotes }}
          />
        </div>
      </div>
    </div>
  );
}

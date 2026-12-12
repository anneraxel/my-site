import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getAdminRedirects } from "@/lib/data/admin";
import { AdminPageHeader } from "@/components/admin/page-header";
import { RedirectsManager } from "@/components/admin/redirects-manager";

export const metadata: Metadata = { title: "Redirects" };

/** /admin/redirects: old web addresses that forward to new ones. */
export default async function AdminRedirectsPage() {
  const [, redirects] = await Promise.all([requireRole("editor"), getAdminRedirects()]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <AdminPageHeader
        title="Redirects"
        description="When you rename a product, category or page, its old address is forwarded automatically. Add other forwards here."
      />
      <RedirectsManager redirects={redirects} />
    </div>
  );
}

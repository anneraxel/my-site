import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getAdminRedirects } from "@/lib/data/admin";
import { AdminPageHeader } from "@/components/admin/page-header";
import { RedirectsManager } from "@/components/admin/redirects-manager";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Redirects" };

/** /admin/redirects: old web addresses that forward to new ones. */
export default async function AdminRedirectsPage() {
  const [, redirects] = await Promise.all([requireRole("editor"), getAdminRedirects()]);
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Redirects"
        description="When you rename a product, category or page, its old address is forwarded automatically. Add other forwards here."
      />
      <RedirectsManager redirects={redirects} />
    </div>
  );
}

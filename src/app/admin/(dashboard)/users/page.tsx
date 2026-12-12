import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getAdminUsers } from "@/lib/data/admin";
import { AdminPageHeader } from "@/components/admin/page-header";
import { SampleNotice } from "@/components/admin/sample-notice";
import { UsersManager } from "@/components/admin/users-manager";

export const metadata: Metadata = { title: "Users & roles" };

/** /admin/users (owner only). */
export default async function AdminUsersPage() {
  const [session, users] = await Promise.all([requireRole("owner"), getAdminUsers()]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <AdminPageHeader title="Users & roles" description="Who can use the admin, and what they may change." />
      <SampleNotice>these are the preview accounts. Real accounts and invitation emails work once the database is connected (Phase 4).</SampleNotice>
      <UsersManager users={users} myEmail={session.email} />
    </div>
  );
}

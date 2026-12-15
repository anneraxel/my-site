import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getAdminMenus } from "@/lib/data/admin";
import { MENU_INFO } from "@/lib/admin/menu-info";
import { AdminPageHeader } from "@/components/admin/page-header";
import { AdminIcon } from "@/components/admin/admin-icons";
import { adminIconButton, adminPanel, adminTable, adminTableWrap } from "@/components/admin/admin-table";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Menus & footer" };

/** /admin/navigation: the header menu, footer links and homepage sidebar (admin and owner). */
export default async function AdminNavigationPage() {
  const [, menus] = await Promise.all([requireRole("admin"), getAdminMenus()]);
  return (
    <div className="space-y-6">
      <AdminPageHeader title="Menus & footer" description="Choose a menu to change its links, their order, icons and pictures." />
      <div className={adminPanel}>
        <div className={adminTableWrap}>
          <table className={`${adminTable.table} min-w-[36rem]`}>
            <thead>
              <tr className={adminTable.headRow}>
                <th scope="col" className={adminTable.th}>Menu</th>
                <th scope="col" className={adminTable.th}>Where it shows</th>
                <th scope="col" className={adminTable.th}>Links</th>
                <th scope="col" className={`${adminTable.th} w-px text-center`}>Action</th>
              </tr>
            </thead>
            <tbody>
              {menus.map((m) => (
                <tr key={m.id} className={adminTable.row}>
                  <td className={adminTable.td}>
                    <Link href={`/admin/navigation/${m.key}`} className="font-bold text-foreground hover:text-primary hover:underline">
                      {MENU_INFO[m.key]?.label ?? m.name}
                    </Link>
                  </td>
                  <td className={`${adminTable.td} text-muted`}>{MENU_INFO[m.key]?.where}</td>
                  <td className={`${adminTable.td} text-foreground`}>{m.items}</td>
                  <td className={`${adminTable.td} text-center`}>
                    <Link href={`/admin/navigation/${m.key}`} className={adminIconButton} title="Edit">
                      <AdminIcon name="pencil" size={16} />
                      <span className="sr-only">Edit {m.name}</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getAdminMenus } from "@/lib/data/admin";
import { MENU_INFO } from "@/lib/admin/menu-info";
import { AdminPageHeader } from "@/components/admin/page-header";

export const metadata: Metadata = { title: "Menus & footer" };

/** /admin/navigation: the header menu, footer links and homepage sidebar (admin and owner). */
export default async function AdminNavigationPage() {
  const [, menus] = await Promise.all([requireRole("admin"), getAdminMenus()]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <AdminPageHeader title="Menus & footer" description="Choose a menu to change its links, their order, icons and pictures." />
      <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-background shadow-sm shadow-black/5">
        {menus.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-40 flex-1">
              <Link href={`/admin/navigation/${m.key}`} className="font-bold text-foreground hover:text-primary hover:underline">
                {MENU_INFO[m.key]?.label ?? m.name}
              </Link>
              <p className="text-xs text-muted">
                {MENU_INFO[m.key]?.where} {m.items} items.
              </p>
            </div>
            <Link href={`/admin/navigation/${m.key}`} className="rounded-full px-2.5 py-1 text-sm font-bold text-primary hover:bg-primary-soft">
              Edit<span className="sr-only"> {m.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

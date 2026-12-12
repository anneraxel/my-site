"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AdminNavGroup } from "@/lib/admin/nav";
import { AdminIcon } from "./admin-icons";

/**
 * Admin sidebar links. The server passes only the links this person's
 * role may use; this component just highlights the current page.
 */
export function AdminSidebarNav({ groups, onNavigate }: { groups: AdminNavGroup[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const isCurrent = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <nav aria-label="Admin" className="space-y-5">
      {groups.map((group, gi) => (
        <div key={group.label || gi}>
          {group.label && (
            <p className="mb-1.5 px-3 text-xs font-bold tracking-wide text-on-primary/60 uppercase">{group.label}</p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const current = isCurrent(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={current ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-sm font-bold transition-colors ${
                      current ? "bg-secondary text-on-secondary" : "text-on-primary/90 hover:bg-white/10 hover:text-on-primary"
                    }`}
                  >
                    <AdminIcon name={item.icon} size={18} />
                    <span className="flex-1">{item.label}</span>
                    {!item.built && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase ${current ? "bg-primary/15" : "bg-white/15"}`}
                        title="This screen is coming in a later step"
                      >
                        Soon
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { AdminNavGroup, AdminShortcut } from "@/lib/admin/nav";
import { ChevronDownIcon } from "@/components/ui/icons";
import { AdminIcon } from "./admin-icons";

/**
 * Admin sidebar: coloured shortcut buttons, then one row per section that
 * opens and closes. The server passes only the links and shortcuts this
 * person's role may use; this component highlights the current page and
 * opens its section.
 */
export function AdminSidebarNav({
  groups,
  shortcuts,
  onNavigate,
}: {
  groups: AdminNavGroup[];
  shortcuts: AdminShortcut[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const isCurrent = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  const sectionOf = (g: AdminNavGroup) => g.items.some((i) => isCurrent(i.href));

  // Sections the person opened or closed; the section of the current page starts open.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const isOpen = (g: AdminNavGroup) => toggled[g.label] ?? sectionOf(g);

  const row = "flex w-full items-center gap-3 border-b border-line px-4 py-3 text-sm text-foreground transition-colors";

  return (
    <nav aria-label="Admin" className="flex flex-col">
      {shortcuts.length > 0 && (
        <ul className="flex gap-2 border-b border-line px-4 py-3" aria-label="Shortcuts">
          {shortcuts.map((s) => (
            <li key={s.href}>
              <Link
                href={s.href}
                onClick={onNavigate}
                title={s.label}
                aria-label={s.label}
                className={`flex size-10 items-center justify-center rounded-[var(--radius-control)] text-white shadow-sm transition-colors ${s.color}`}
              >
                <AdminIcon name={s.icon} size={18} />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <ul>
        {groups.map((group, gi) => {
          // A section without a name (Dashboard) is a plain link.
          if (!group.label) {
            return group.items.map((item) => {
              const current = isCurrent(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={current ? "page" : undefined}
                    className={`${row} ${current ? "bg-primary-soft font-bold text-primary" : "hover:bg-surface"}`}
                  >
                    <AdminIcon name={item.icon} size={18} className="shrink-0 text-muted" />
                    <span className="flex-1">{item.label}</span>
                  </Link>
                </li>
              );
            });
          }

          const open = isOpen(group);
          const panelId = `admin-nav-section-${gi}`;
          return (
            <li key={group.label}>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setToggled((t) => ({ ...t, [group.label]: !open }))}
                className={`${row} ${sectionOf(group) ? "text-primary" : ""} hover:bg-surface`}
              >
                <AdminIcon name={group.icon ?? group.items[0].icon} size={18} className="shrink-0 text-muted" />
                <span className="flex-1 text-left">{group.label}</span>
                <ChevronDownIcon size={16} className={`shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
              </button>
              <ul id={panelId} hidden={!open} className="border-b border-line bg-surface/60 py-1">
                {group.items.map((item) => {
                  const current = isCurrent(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={current ? "page" : undefined}
                        className={`flex items-center border-l-4 py-2 pr-4 pl-[42px] text-sm transition-colors ${
                          current
                            ? "border-primary bg-primary-soft font-bold text-primary"
                            : "border-transparent text-foreground hover:bg-surface hover:text-primary"
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

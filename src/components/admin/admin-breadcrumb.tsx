"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ADMIN_NAV } from "@/lib/admin/nav";
import { AdminIcon } from "./admin-icons";

interface Crumb {
  label: string;
  href?: string;
}

/** Works out "Home › Catalogue › Products › Add new" from the sidebar labels. */
function crumbsFor(path: string): Crumb[] {
  const crumbs: Crumb[] = [{ label: "Home", href: "/admin" }];
  if (path === "/admin") return crumbs;
  if (path === "/admin/search") return [...crumbs, { label: "Search" }];

  for (const group of ADMIN_NAV) {
    const item = group.items.find((i) => i.href !== "/admin" && (path === i.href || path.startsWith(`${i.href}/`)));
    if (!item) continue;
    if (group.label) crumbs.push({ label: group.label });
    crumbs.push({ label: item.label, href: item.href });
    const rest = path.slice(item.href.length + 1);
    if (rest) crumbs.push({ label: rest === "new" ? "Add new" : "Details" });
    return crumbs;
  }
  return crumbs;
}

/** Thin strip under the blue top bar showing where you are in the admin. */
export function AdminBreadcrumb({ aside }: { aside?: ReactNode }) {
  const crumbs = crumbsFor(usePathname());
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-background px-4 py-2.5 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={`${c.label}-${i}`} className="flex items-center gap-1.5">
              {i === 0 && <AdminIcon name="home" size={15} className="text-primary" />}
              {c.href && !last ? (
                <Link href={c.href} className="text-primary hover:underline">
                  {c.label}
                </Link>
              ) : (
                <span className={last ? "font-bold text-foreground" : ""} aria-current={last ? "page" : undefined}>
                  {c.label}
                </span>
              )}
              {!last && <AdminIcon name="chevronRight" size={14} />}
            </li>
          );
        })}
      </ol>
    </nav>
    {aside && <div className="hidden md:block">{aside}</div>}
    </div>
  );
}

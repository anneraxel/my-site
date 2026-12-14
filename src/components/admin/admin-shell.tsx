"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AdminNavGroup, AdminShortcut } from "@/lib/admin/nav";
import { CloseIcon, MenuIcon } from "@/components/ui/icons";
import { AdminSidebarNav } from "./admin-sidebar";
import { AdminBreadcrumb } from "./admin-breadcrumb";

/**
 * Admin page frame: white sidebar with a blue header on large screens, a
 * slide-in menu on phones and tablets, a blue top bar and a breadcrumb strip.
 */
export function AdminShell({
  brand,
  groups,
  shortcuts,
  topBar,
  notice,
  children,
}: {
  brand: ReactNode;
  groups: AdminNavGroup[];
  shortcuts: AdminShortcut[];
  topBar: ReactNode;
  /** Optional note shown at the right of the breadcrumb strip. */
  notice?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => {
    setOpen(false);
    menuButton.current?.focus();
  };

  return (
    <div className="flex min-h-screen bg-surface">
      {/* Large screens: fixed sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto border-r border-line bg-background lg:flex">
        <div className="flex h-16 shrink-0 items-center bg-primary px-4 text-on-primary">{brand}</div>
        <AdminSidebarNav groups={groups} shortcuts={shortcuts} />
      </aside>

      {/* Phones and tablets: slide-in menu */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close menu" tabIndex={-1} onClick={close} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-y-auto bg-background shadow-xl">
            <div className="flex h-16 shrink-0 items-center justify-between bg-primary px-4 text-on-primary">
              {brand}
              <button
                ref={closeButton}
                type="button"
                onClick={close}
                className="rounded-full p-2 hover:bg-white/10"
                aria-label="Close menu"
              >
                <CloseIcon />
              </button>
            </div>
            <AdminSidebarNav groups={groups} shortcuts={shortcuts} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 bg-primary px-4 text-on-primary shadow-sm sm:px-6">
          <button
            ref={menuButton}
            type="button"
            onClick={() => setOpen(true)}
            className="-ml-2 rounded-full p-2 hover:bg-white/10 lg:hidden"
            aria-label="Open admin menu"
            aria-expanded={open}
          >
            <MenuIcon />
          </button>
          {topBar}
        </header>
        <AdminBreadcrumb aside={notice} />
        <main id="admin-main" className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}

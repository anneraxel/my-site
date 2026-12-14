"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { signOut } from "@/lib/actions/admin-session";
import { AdminIcon } from "./admin-icons";

/** "Welcome, Rachelle ▾" in the blue top bar; opens a small menu with the account details and Sign out. */
export function AdminUserMenu({ name, email, role, canSeeActivity }: { name: string; email: string; role: string; canSeeActivity: boolean }) {
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-foreground hover:bg-primary-soft hover:text-primary";

  return (
    <div ref={box} className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        className="flex items-center gap-2 rounded-[4px] py-1 pr-1 pl-2 hover:bg-white/10"
      >
        <span className="hidden text-sm sm:inline">
          <span className="opacity-80">Welcome, </span>
          <span className="font-bold">{name}</span>
        </span>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15" aria-hidden="true">
          <AdminIcon name="user" size={18} />
        </span>
        <AdminIcon name="chevronDown" size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
        <span className="sr-only sm:hidden">Account menu for {name}</span>
      </button>

      {open && (
        <div id={menuId} className="absolute top-full right-0 z-50 mt-2 w-64 overflow-hidden rounded-[4px] border border-line bg-background text-foreground shadow-lg">
          <div className="border-b border-line bg-surface px-4 py-3">
            <p className="font-bold">{name}</p>
            <p className="text-xs break-all text-muted">{email}</p>
            <p className="mt-1 inline-block rounded-full bg-primary-soft px-2 py-0.5 text-xs font-bold text-primary">{role}</p>
          </div>
          <a href="/" target="_blank" rel="noopener noreferrer" className={item} onClick={() => setOpen(false)}>
            <AdminIcon name="globe" size={16} /> View website
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          {canSeeActivity && (
            <Link href="/admin/activity" className={item} onClick={() => setOpen(false)}>
              <AdminIcon name="history" size={16} /> Activity log
            </Link>
          )}
          <form action={signOut} onSubmit={() => setSigningOut(true)} className="border-t border-line">
            <button type="submit" disabled={signingOut} className={`${item} text-red-700 hover:bg-red-50 hover:text-red-700 disabled:opacity-60`}>
              <AdminIcon name="logout" size={16} /> {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

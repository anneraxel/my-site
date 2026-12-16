"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { AdminIcon, type AdminIconName } from "./admin-icons";

export interface AdminTab<T extends string> {
  id: T;
  label: string;
  icon: AdminIconName;
}

/** One tab: icon above the name, joined to its neighbours like folder index tabs. */
export const adminTabClass = "relative -mb-px -ml-px flex min-w-20 shrink-0 flex-col items-center gap-0.5 border px-3 pt-2 pb-1.5 text-xs first:ml-0";

/**
 * Row of tabs with an icon above each name (product editor, site settings).
 * A red number on a tab counts the problems in it. Each tab's panel should
 * have id `tab-<id>` and aria-labelledby `tab-<id>-button`.
 */
export function AdminTabBar<T extends string>({
  tabs,
  tab,
  onChange,
  errorCounts,
  label,
  before,
}: {
  tabs: AdminTab<T>[];
  tab: T;
  onChange: (t: T) => void;
  errorCounts?: Partial<Record<T, number>>;
  /** Read out by screen readers, e.g. "Product sections". */
  label: string;
  /** Shown before the tabs, e.g. a "View" link. */
  before?: ReactNode;
}) {
  const move = (e: KeyboardEvent, i: number) => {
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const t = tabs[(next + tabs.length) % tabs.length];
    onChange(t.id);
    document.getElementById(`tab-${t.id}-button`)?.focus();
  };
  return (
    <div className="flex overflow-x-auto border-b border-line">
      {before}
      <div role="tablist" aria-label={label} className="flex">
        {tabs.map((t, i) => {
          const active = t.id === tab;
          const count = errorCounts?.[t.id] ?? 0;
          return (
            <button
              key={t.id}
              id={`tab-${t.id}-button`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`tab-${t.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(t.id)}
              onKeyDown={(e) => move(e, i)}
              className={`${adminTabClass} ${
                active
                  ? "border-line border-t-primary border-b-background bg-background font-bold text-primary shadow-[inset_0_2px_0_var(--color-primary)]"
                  : "border-line bg-surface text-muted hover:bg-background hover:text-primary"
              }`}
            >
              <AdminIcon name={t.icon} size={18} />
              {t.label}
              {count > 0 && (
                <span className="absolute top-1 right-1 flex min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] leading-[18px] font-bold text-white">
                  {count}
                  <span className="sr-only"> {count === 1 ? "problem" : "problems"}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

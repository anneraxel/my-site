"use client";

import Link from "next/link";
import { forwardRef, useId, useState, type KeyboardEvent } from "react";
import type { NavItem } from "@/lib/data/menus";
import { ChevronDownIcon, CloseIcon, NavIcon } from "@/components/ui/icons";

/**
 * Panel that slides in from the right with the catalogue (the "Homepage
 * sidebar" menu): one tab per top-level group, then its links; links with
 * sub-links fold open.
 */
export const ProductsDrawer = forwardRef<HTMLDialogElement, { items: NavItem[]; onClose: () => void }>(function ProductsDrawer({ items, onClose }, ref) {
  const [tab, setTab] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const baseId = useId();
  const current = items[tab] ?? items[0];

  const onTabKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (tab + (e.key === "ArrowRight" ? 1 : items.length - 1)) % items.length;
    setTab(next);
    document.getElementById(`${baseId}-tab-${next}`)?.focus();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${baseId}-title`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-0 ml-auto h-dvh max-h-dvh w-[min(24rem,100vw)] max-w-none overflow-hidden border-0 bg-background p-0 text-foreground shadow-2xl transition-transform duration-300 backdrop:bg-black/45 starting:open:translate-x-full"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4">
          <div>
            <h2 id={`${baseId}-title`} className="font-heading text-xl font-bold">
              Products menu
            </h2>
            <p className="text-sm text-muted">Browse our full catalogue</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-foreground hover:bg-line"
            aria-label="Close"
          >
            <CloseIcon className="size-5" aria-hidden />
          </button>
        </div>

        {items.length > 1 && (
          <div role="tablist" aria-label="Product groups" className="mx-5 flex gap-1 rounded-[var(--radius-card)] bg-surface p-1">
            {items.map((group, i) => (
              <button
                key={group.id}
                id={`${baseId}-tab-${i}`}
                type="button"
                role="tab"
                aria-selected={i === tab}
                aria-controls={`${baseId}-panel`}
                tabIndex={i === tab ? 0 : -1}
                onClick={() => setTab(i)}
                onKeyDown={onTabKey}
                className={`flex min-h-10 flex-1 items-center justify-center gap-2 rounded-[var(--radius-control)] px-2 text-sm font-bold ${
                  i === tab ? "bg-background text-primary shadow-sm" : "text-muted hover:text-foreground"
                }`}
              >
                <NavIcon icon={group.icon} size={16} aria-hidden />
                <span className="truncate">{group.label}</span>
              </button>
            ))}
          </div>
        )}

        {current && (
          <div
            id={`${baseId}-panel`}
            role={items.length > 1 ? "tabpanel" : undefined}
            aria-labelledby={items.length > 1 ? `${baseId}-tab-${tab}` : undefined}
            className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-6"
          >
            <p className="mb-2 text-xs font-bold tracking-wider text-muted uppercase">{items.length > 1 ? "Shop by category" : current.label}</p>
            <ul>
              {current.children.map((item) => {
                const open = openId === item.id;
                const panelId = `${baseId}-${item.id}`;
                return (
                  <li key={item.id}>
                    <div className={`flex items-center rounded-[var(--radius-control)] ${open ? "bg-primary-soft" : "hover:bg-surface"}`}>
                      {item.href ? (
                        <Link href={item.href} onClick={onClose} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 px-2 text-sm hover:text-primary">
                          <span className="flex size-6 shrink-0 items-center justify-center text-primary">
                            <NavIcon icon={item.icon} size={18} aria-hidden />
                          </span>
                          <span className="truncate">{item.label}</span>
                        </Link>
                      ) : (
                        <span className="flex min-h-11 min-w-0 flex-1 items-center gap-3 px-2 text-sm">
                          <span className="flex size-6 shrink-0 items-center justify-center text-primary">
                            <NavIcon icon={item.icon} size={18} aria-hidden />
                          </span>
                          <span className="truncate">{item.label}</span>
                        </span>
                      )}
                      {item.children.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setOpenId(open ? null : item.id)}
                          aria-expanded={open}
                          aria-controls={panelId}
                          aria-label={`${open ? "Hide" : "Show"} ${item.label} types`}
                          className="flex size-11 shrink-0 items-center justify-center text-muted hover:text-primary"
                        >
                          <ChevronDownIcon size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
                        </button>
                      )}
                    </div>
                    {item.children.length > 0 && (
                      <ul id={panelId} hidden={!open} className="mt-1 mb-2 ml-5 border-l-2 border-primary-soft pl-4">
                        {item.href && (
                          <li>
                            <Link href={item.href} onClick={onClose} className="flex min-h-10 items-center text-sm font-bold text-foreground hover:text-primary">
                              View all {item.label}
                            </Link>
                          </li>
                        )}
                        {item.children.map((child) =>
                          child.href ? (
                            <li key={child.id}>
                              <Link href={child.href} onClick={onClose} className="flex min-h-10 items-center text-sm text-foreground hover:text-primary">
                                {child.label}
                              </Link>
                            </li>
                          ) : null,
                        )}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="border-t border-line px-5 py-4">
          <Link href="/products" onClick={onClose} className="flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-bold text-on-primary hover:bg-primary-strong">
            View all products
          </Link>
        </div>
      </div>
    </dialog>
  );
});

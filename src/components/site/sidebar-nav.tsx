"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { NavItem } from "@/lib/data/menus";
import { ChevronRightIcon, NavIcon } from "@/components/ui/icons";

/**
 * Catalogue sidebar (the "sidebar" menu): each top-level item is a card with
 * a heading; its links can fold open to show sub-links (arrow button).
 */
export function SidebarNav({ items }: { items: NavItem[] }) {
  return (
    <nav aria-label="Browse products" className="space-y-4">
      {items.map((card) => (
        <div
          key={card.id}
          className="rounded-[var(--radius-card)] border border-line bg-background p-3 shadow-sm shadow-black/5"
        >
          <p className="flex items-center gap-2 px-2 pt-1 pb-2 text-xs font-bold tracking-wider text-muted uppercase">
            <NavIcon icon={card.icon} size={15} />
            {card.href ? (
              <Link href={card.href} className="hover:text-primary">
                {card.label}
              </Link>
            ) : (
              card.label
            )}
          </p>
          <ul>
            {card.children.map((link) => (
              <SidebarRow key={link.id} item={link} />
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarRow({ item }: { item: NavItem }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const hasChildren = item.children.length > 0;

  const label = (
    <>
      <span className="flex size-6 shrink-0 items-center justify-center text-primary">
        <NavIcon icon={item.icon} size={17} />
      </span>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
    </>
  );

  return (
    <li>
      <div className="flex items-center rounded-[var(--radius-control)] hover:bg-surface">
        {item.href ? (
          <Link
            href={item.href}
            target={item.newTab ? "_blank" : undefined}
            className="flex min-h-9 min-w-0 flex-1 items-center gap-2 px-2 text-sm text-foreground hover:text-primary"
          >
            {label}
          </Link>
        ) : (
          <span className="flex min-h-9 min-w-0 flex-1 items-center gap-2 px-2 text-sm">{label}</span>
        )}
        {hasChildren && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={`${open ? "Hide" : "Show"} ${item.label} options`}
            className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-muted hover:text-primary"
          >
            <ChevronRightIcon size={16} className={`transition-transform ${open ? "rotate-90" : ""}`} />
          </button>
        )}
      </div>
      {hasChildren && (
        <ul id={panelId} hidden={!open} className="mb-1 ml-5 border-l-2 border-line pl-3">
          {item.children.map((child) =>
            child.href ? (
              <li key={child.id}>
                <Link
                  href={child.href}
                  target={child.newTab ? "_blank" : undefined}
                  className="flex min-h-8 items-center rounded-[var(--radius-control)] px-2 text-sm text-muted hover:bg-surface hover:text-primary"
                >
                  {child.label}
                </Link>
              </li>
            ) : null,
          )}
        </ul>
      )}
    </li>
  );
}

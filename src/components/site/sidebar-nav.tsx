"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { NavItem } from "@/lib/data/menus";
import { ChevronRightIcon, NavIcon } from "@/components/ui/icons";

/**
 * Catalogue sidebar (the "sidebar" menu). Each top-level item is a card
 * with a heading. Links with sub-links open a panel to the right:
 * on hover with a mouse, or with the arrow button (keyboard and touch).
 */
export function SidebarNav({ items }: { items: NavItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  const close = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    setOpenId(null);
  }, []);

  // Close when the page is hidden by client-side navigation (Activity).
  useLayoutEffect(() => () => setOpenId(null), []);

  useEffect(() => {
    if (!openId) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openId, close]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const onHover = useCallback((id: string | null, e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpenId(id), id ? 80 : 180);
  }, []);

  return (
    <nav ref={navRef} aria-label="Browse products" className="space-y-4">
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
              <SidebarRow
                key={link.id}
                item={link}
                open={openId === link.id}
                onToggle={() => setOpenId(openId === link.id ? null : link.id)}
                onNavigate={close}
                onPointerEnter={(e) => onHover(link.children.length > 0 ? link.id : null, e)}
                onPointerLeave={(e) => onHover(null, e)}
              />
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarRow({
  item,
  open,
  onToggle,
  onNavigate,
  onPointerEnter,
  onPointerLeave,
}: {
  item: NavItem;
  open: boolean;
  onToggle: () => void;
  onNavigate: () => void;
  onPointerEnter: (e: React.PointerEvent) => void;
  onPointerLeave: (e: React.PointerEvent) => void;
}) {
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
    <li
      className="relative"
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onBlur={(e) => {
        if (open && !e.currentTarget.contains(e.relatedTarget as Node | null)) onNavigate();
      }}
    >
      <div
        className={`flex items-center rounded-[var(--radius-control)] ${open ? "bg-primary-soft text-primary" : "hover:bg-surface"}`}
      >
        {item.href ? (
          <Link
            href={item.href}
            target={item.newTab ? "_blank" : undefined}
            onClick={onNavigate}
            className="flex min-h-9 min-w-0 flex-1 items-center gap-2 px-2 text-sm hover:text-primary"
          >
            {label}
          </Link>
        ) : (
          <span className="flex min-h-9 min-w-0 flex-1 items-center gap-2 px-2 text-sm">{label}</span>
        )}
        {hasChildren && (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={`${open ? "Hide" : "Show"} ${item.label} types`}
            className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-muted hover:text-primary"
          >
            <ChevronRightIcon size={16} />
          </button>
        )}
      </div>

      {hasChildren && (
        // pl-2 bridges the gap so the mouse can travel from the row to the panel.
        <div id={panelId} hidden={!open} className="absolute top-0 left-full z-30 w-64 pl-2">
          <div className="rounded-[var(--radius-card)] border border-line bg-background p-2 shadow-xl shadow-black/10">
            <ul>
              {item.href && (
                <li>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    className="flex min-h-9 items-center rounded-[var(--radius-control)] px-3 text-sm font-bold text-foreground hover:bg-surface hover:text-primary"
                  >
                    View all {item.label}
                  </Link>
                </li>
              )}
              {item.children.map((child) =>
                child.href ? (
                  <li key={child.id}>
                    <Link
                      href={child.href}
                      target={child.newTab ? "_blank" : undefined}
                      onClick={onNavigate}
                      className="flex min-h-9 items-center rounded-[var(--radius-control)] px-3 text-sm text-foreground hover:bg-surface hover:text-primary"
                    >
                      {child.label}
                    </Link>
                  </li>
                ) : null,
              )}
            </ul>
          </div>
        </div>
      )}
    </li>
  );
}

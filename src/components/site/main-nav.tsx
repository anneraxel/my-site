"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { NavItem } from "@/lib/data/menus";
import { Container } from "@/components/ui/container";
import { ArrowRightIcon, ChevronDownIcon } from "@/components/ui/icons";
import { buttonClasses } from "@/components/ui/button";

/**
 * Desktop navigation bar with dropdowns.
 * - Items whose children have their own children open a full-width mega-menu.
 * - Other items with children open a small dropdown.
 * Mouse: opens on hover. Touch: tap to open/close. Keyboard: Enter/Space
 * toggles, Escape closes, moving focus away closes.
 */
export function MainNav({ items }: { items: NavItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const buttonRefs = useRef(new Map<string, HTMLButtonElement>());

  const close = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    setOpenId(null);
  }, []);

  // Close the menu if the page is hidden by client-side navigation (Activity).
  useLayoutEffect(() => () => setOpenId(null), []);

  useEffect(() => {
    if (!openId) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        buttonRefs.current.get(openId)?.focus();
        close();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openId, close]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const hoverOpen = (id: string) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(closeTimer.current);
    setOpenId(id);
  };
  const hoverClose = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpenId(null), 150);
  };

  return (
    <nav ref={navRef} aria-label="Main" className="relative border-t border-line bg-background">
      <Container>
        <ul className="flex items-center gap-1">
          {items.map((item) => {
            if (item.children.length === 0) {
              return item.href ? (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    target={item.newTab ? "_blank" : undefined}
                    className="inline-flex h-12 items-center rounded-full px-4 text-sm font-bold text-foreground hover:text-primary"
                  >
                    {item.label}
                  </Link>
                </li>
              ) : null;
            }

            const isMega = item.children.some((c) => c.children.length > 0);
            const isOpen = openId === item.id;
            const panelId = `nav-panel-${item.id}`;

            return (
              <li
                key={item.id}
                className={isMega ? undefined : "relative"}
                onPointerEnter={hoverOpen(item.id)}
                onPointerLeave={hoverClose}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) close();
                }}
              >
                <button
                  ref={(el) => {
                    if (el) buttonRefs.current.set(item.id, el);
                    else buttonRefs.current.delete(item.id);
                  }}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className={`inline-flex h-12 items-center gap-1 rounded-full px-4 text-sm font-bold hover:text-primary ${
                    isOpen ? "text-primary" : "text-foreground"
                  }`}
                >
                  {item.label}
                  <ChevronDownIcon
                    size={16}
                    className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {isMega ? (
                  <MegaPanel id={panelId} item={item} open={isOpen} onNavigate={close} />
                ) : (
                  <DropdownPanel id={panelId} item={item} open={isOpen} onNavigate={close} />
                )}
              </li>
            );
          })}
        </ul>
      </Container>
    </nav>
  );
}

type PanelProps = { id: string; item: NavItem; open: boolean; onNavigate: () => void };

function NavLink({ item, onNavigate, className }: { item: NavItem; onNavigate: () => void; className: string }) {
  if (!item.href) return <span className={className}>{item.label}</span>;
  return (
    <Link
      href={item.href}
      target={item.newTab ? "_blank" : undefined}
      onClick={onNavigate}
      className={className}
    >
      {item.label}
    </Link>
  );
}

function MegaPanel({ id, item, open, onNavigate }: PanelProps) {
  return (
    <div
      id={id}
      hidden={!open}
      className="absolute inset-x-0 top-full z-50 border-t border-line bg-background shadow-xl shadow-black/10"
    >
      <Container className="grid grid-cols-[1fr_18rem] gap-10 py-8">
        <div className="grid grid-cols-4 gap-8">
          {item.children.map((column) => (
            <div key={column.id}>
              <NavLink
                item={column}
                onNavigate={onNavigate}
                className="font-heading text-base font-bold text-primary hover:underline"
              />
              {column.children.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {column.children.map((link) => (
                    <li key={link.id}>
                      <NavLink
                        item={link}
                        onNavigate={onNavigate}
                        className="text-sm text-muted hover:text-primary hover:underline"
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-col justify-between rounded-[var(--radius-card)] bg-primary-soft p-6">
          <div>
            <p className="font-heading text-lg font-bold text-primary">{item.label}</p>
            {item.description && <p className="mt-2 text-sm text-muted">{item.description}</p>}
          </div>
          {item.href && (
            <Link href={item.href} onClick={onNavigate} className={buttonClasses("primary", "sm", "mt-5 self-start")}>
              View all
              <ArrowRightIcon size={16} />
            </Link>
          )}
        </div>
      </Container>
    </div>
  );
}

function DropdownPanel({ id, item, open, onNavigate }: PanelProps) {
  return (
    <div
      id={id}
      hidden={!open}
      className="absolute top-full left-0 z-50 w-80 rounded-[var(--radius-card)] border border-line bg-background p-2 shadow-xl shadow-black/10"
    >
      <ul>
        {item.children.map((child) => (
          <li key={child.id}>
            {child.href ? (
              <Link
                href={child.href}
                target={child.newTab ? "_blank" : undefined}
                onClick={onNavigate}
                className="block rounded-[var(--radius-control)] px-4 py-3 hover:bg-primary-soft"
              >
                <span className="block text-sm font-bold text-primary">{child.label}</span>
                {child.description && <span className="mt-0.5 block text-xs text-muted">{child.description}</span>}
              </Link>
            ) : (
              <span className="block px-4 py-3 text-sm font-bold">{child.label}</span>
            )}
          </li>
        ))}
      </ul>
      {item.href && (
        <Link
          href={item.href}
          onClick={onNavigate}
          className="mt-1 flex items-center gap-1 rounded-[var(--radius-control)] px-4 py-3 text-sm font-bold text-primary hover:bg-primary-soft"
        >
          View all <ArrowRightIcon size={16} />
        </Link>
      )}
    </div>
  );
}

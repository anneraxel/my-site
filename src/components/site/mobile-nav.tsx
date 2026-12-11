"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { NavItem } from "@/lib/data/menus";
import { ArrowRightIcon, ChevronDownIcon, CloseIcon, MenuIcon, NavIcon } from "@/components/ui/icons";

/**
 * Slide-in menu for phones and tablets. Uses the browser's built-in
 * <dialog>, which keeps keyboard focus inside and closes on Escape.
 * Sub-menus use <details>, which works by tap, click and keyboard.
 */
export function MobileNav({ items, footer, search }: { items: NavItem[]; footer?: ReactNode; search?: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Close if the page is hidden by client-side navigation (Activity).
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog?.close();
  }, []);

  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="-ml-2 flex size-11 items-center justify-center rounded-full text-primary hover:bg-primary-soft"
        aria-label="Open menu"
        aria-haspopup="dialog"
      >
        <MenuIcon size={24} />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Menu"
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(24rem,90vw)] max-w-none overflow-y-auto bg-background p-0 text-foreground shadow-2xl"
        onClick={(e) => {
          // Close when the dark backdrop or any link is clicked.
          if (e.target === e.currentTarget || (e.target as HTMLElement).closest("a")) close();
        }}
      >
        <div className="flex min-h-full flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <span className="font-heading text-lg font-bold text-primary">Menu</span>
            <button
              type="button"
              onClick={close}
              className="-mr-2 flex size-11 items-center justify-center rounded-full hover:bg-primary-soft"
              aria-label="Close menu"
            >
              <CloseIcon size={22} />
            </button>
          </div>

          {search && <div className="px-5 pt-4">{search}</div>}

          <nav aria-label="Main" className="flex-1 px-3 py-3">
            <ul>
              {items.map((item) => (
                <MobileItem key={item.id} item={item} />
              ))}
            </ul>
          </nav>

          {footer && <div className="border-t border-line px-5 py-5">{footer}</div>}
        </div>
      </dialog>
    </>
  );
}

const rowLink =
  "flex min-h-11 items-center gap-3 rounded-[var(--radius-control)] px-3 text-sm hover:bg-primary-soft";

function MobileLink({ item }: { item: NavItem }) {
  if (!item.href) return null;
  return (
    <li>
      <Link href={item.href} target={item.newTab ? "_blank" : undefined} className={rowLink}>
        {item.icon && (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <NavIcon name={item.icon} size={16} />
          </span>
        )}
        <span className="font-bold">{item.label}</span>
      </Link>
    </li>
  );
}

/** Top-level item: a plain link, or a fold-out section with its groups inside. */
function MobileItem({ item }: { item: NavItem }) {
  if (item.children.length === 0) {
    if (!item.href) return null;
    return (
      <li>
        <Link
          href={item.href}
          target={item.newTab ? "_blank" : undefined}
          className="flex min-h-12 items-center rounded-[var(--radius-control)] px-3 text-base font-bold hover:bg-primary-soft"
        >
          {item.label}
        </Link>
      </li>
    );
  }

  const looseLinks = item.children.filter((c) => c.children.length === 0);
  const groups = item.children.filter((c) => c.children.length > 0);

  return (
    <li>
      <details className="group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between rounded-[var(--radius-control)] px-3 text-base font-bold hover:bg-primary-soft [&::-webkit-details-marker]:hidden">
          {item.label}
          <ChevronDownIcon size={18} className="text-primary transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-4 pt-1 pb-4 pl-3">
          {item.href && (
            <Link
              href={item.href}
              className="flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] px-3 text-sm font-bold text-primary hover:bg-primary-soft"
            >
              View {item.label.toLowerCase()} <ArrowRightIcon size={16} />
            </Link>
          )}
          {looseLinks.length > 0 && (
            <ul>
              {looseLinks.map((link) => (
                <MobileLink key={link.id} item={link} />
              ))}
            </ul>
          )}
          {groups.map((group) => {
            const isCards = group.children.some((c) => c.image);
            return (
              <div key={group.id}>
                {!isCards && (
                  <p className="px-3 pb-1 text-xs font-bold tracking-wider text-muted uppercase">{group.label}</p>
                )}
                <ul>
                  {group.children.map((link) => (
                    <MobileLink key={link.id} item={link} />
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </details>
    </li>
  );
}

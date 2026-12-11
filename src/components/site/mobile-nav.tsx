"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { NavItem } from "@/lib/data/menus";
import { ChevronDownIcon, CloseIcon, MenuIcon } from "@/components/ui/icons";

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
                <MobileItem key={item.id} item={item} level={0} />
              ))}
            </ul>
          </nav>

          {footer && <div className="border-t border-line px-5 py-5">{footer}</div>}
        </div>
      </dialog>
    </>
  );
}

function MobileItem({ item, level }: { item: NavItem; level: number }) {
  const text = level === 0 ? "text-base font-bold" : level === 1 ? "text-sm font-bold" : "text-sm";
  const pad = level === 0 ? "px-3" : level === 1 ? "pl-6 pr-3" : "pl-10 pr-3";

  if (item.children.length === 0) {
    if (!item.href) return null;
    return (
      <li>
        <Link
          href={item.href}
          target={item.newTab ? "_blank" : undefined}
          className={`flex min-h-11 items-center rounded-[var(--radius-control)] ${pad} ${text} hover:bg-primary-soft`}
        >
          {item.label}
        </Link>
      </li>
    );
  }

  return (
    <li>
      <details className="group">
        <summary
          className={`flex min-h-11 cursor-pointer list-none items-center justify-between rounded-[var(--radius-control)] ${pad} ${text} hover:bg-primary-soft [&::-webkit-details-marker]:hidden`}
        >
          {item.label}
          <ChevronDownIcon size={18} className="text-primary transition-transform group-open:rotate-180" />
        </summary>
        <ul className="pb-2">
          {item.href && (
            <li>
              <Link
                href={item.href}
                className={`flex min-h-11 items-center rounded-[var(--radius-control)] ${
                  level === 0 ? "pl-6 pr-3" : "pl-10 pr-3"
                } text-sm font-bold text-primary hover:bg-primary-soft`}
              >
                {level === 0 ? "View all" : `All ${item.label}`}
              </Link>
            </li>
          )}
          {item.children.map((child) => (
            <MobileItem key={child.id} item={child} level={level + 1} />
          ))}
        </ul>
      </details>
    </li>
  );
}

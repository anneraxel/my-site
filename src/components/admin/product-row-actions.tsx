"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useLayoutEffect, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { deleteProduct, duplicateProduct, type ProductActionResult } from "@/lib/actions/products";
import type { ProductTab } from "@/lib/admin/product-tabs";
import type { ContentStatus } from "@/lib/types";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ActionMessage, toneFor } from "./action-message";
import { AdminIcon, type AdminIconName } from "./admin-icons";

/** Menu entries that open a tab of the product editor. */
const TAB_LINKS: { tab: ProductTab; label: string; icon: AdminIconName }[] = [
  { tab: "details", label: "Edit", icon: "pencil" },
  { tab: "description", label: "Description", icon: "file" },
  { tab: "pictures", label: "Pictures", icon: "image" },
  { tab: "price", label: "Price", icon: "dollar" },
  { tab: "settings", label: "Settings", icon: "settings" },
  { tab: "google", label: "Google search", icon: "search" },
];

const MENU_WIDTH = 208; // px, matches w-52
const itemClass =
  "flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-sm text-foreground outline-none hover:bg-primary hover:text-on-primary focus-visible:bg-primary focus-visible:text-on-primary";

/** The "Action ▾" menu for one product in the admin list. */
export function ProductRowActions({
  id,
  name,
  slug,
  status,
  canDelete,
}: {
  id: string;
  name: string;
  slug: string;
  status: ContentStatus;
  canDelete: boolean;
}) {
  const router = useRouter();
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<{ top: number; left: number } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<ProductActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"duplicate" | "delete" | null>(null);

  // The table scrolls sideways, which would cut the menu off, so the menu is
  // placed on top of the page next to the button (above it if there's no room below).
  useLayoutEffect(() => {
    if (!open) return;
    const button = buttonRef.current;
    const menu = menuRef.current;
    if (!button || !menu) return;
    const r = button.getBoundingClientRect();
    const height = menu.offsetHeight;
    const fitsBelow = window.innerHeight - r.bottom >= height + 8;
    const fitsAbove = r.top >= height + 8;
    const top = fitsBelow
      ? r.bottom + 4
      : fitsAbove
        ? r.top - height - 4
        : Math.max(8, window.innerHeight - height - 8); // too little room either way: keep it on screen
    const left = Math.max(8, Math.min(r.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8));
    setPlace({ top, left });
    menu.querySelector<HTMLElement>("[role=menuitem]")?.focus();
  }, [open]);

  // Close on a click elsewhere, on scrolling or on resizing.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !buttonRef.current?.contains(t)) setOpen(false);
    };
    const close = () => setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const closeMenu = (focusButton = true) => {
    setOpen(false);
    setPlace(null);
    if (focusButton) buttonRef.current?.focus();
  };

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") {
      e.preventDefault();
      closeMenu();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(i + 1) % items.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(i - 1 + items.length) % items.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      items[items.length - 1]?.focus();
    } else if (e.key === "Tab") {
      closeMenu(false);
    }
  };

  const run = (kind: "duplicate" | "delete") => {
    setBusy(kind);
    setResult(null);
    startTransition(async () => {
      const r = kind === "duplicate" ? await duplicateProduct(id) : await deleteProduct(id);
      if (r.ok && kind === "duplicate" && r.id) {
        router.push(`/admin/products/${r.id}`);
        return;
      }
      setResult(r);
      setBusy(null);
      setConfirming(false);
    });
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Actions for ${name}`}
        disabled={pending}
        onClick={() => (open ? closeMenu() : setOpen(true))}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={`inline-flex h-8 items-center gap-1 border border-line bg-background px-2.5 text-sm whitespace-nowrap text-foreground hover:border-primary hover:text-primary disabled:opacity-60 ${
          open ? "border-primary text-primary" : ""
        } ${pending ? "animate-pulse" : ""}`}
      >
        {busy === "duplicate" ? "Duplicating…" : busy === "delete" ? "Deleting…" : "Action"}
        <AdminIcon name="chevronDown" size={14} />
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={`Actions for ${name}`}
          onKeyDown={onMenuKey}
          style={{ top: place?.top ?? -9999, left: place?.left ?? -9999, width: MENU_WIDTH }}
          className="fixed z-50 border border-line bg-background py-1 shadow-lg shadow-black/15"
        >
          {status === "published" && (
            <a
              role="menuitem"
              tabIndex={-1}
              href={`/products/${slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={itemClass}
              onClick={() => closeMenu(false)}
            >
              <AdminIcon name="globe" size={15} />
              View on website
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
          {TAB_LINKS.map((l) => (
            <Link
              key={l.tab}
              role="menuitem"
              tabIndex={-1}
              href={l.tab === "details" ? `/admin/products/${id}` : `/admin/products/${id}?tab=${l.tab}`}
              className={itemClass}
              onClick={() => closeMenu(false)}
            >
              <AdminIcon name={l.icon} size={15} />
              {l.label}
            </Link>
          ))}
          <div role="separator" className="my-1 border-t border-line" />
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            className={itemClass}
            onClick={() => {
              closeMenu();
              run("duplicate");
            }}
          >
            <AdminIcon name="copy" size={15} />
            Duplicate product
          </button>
          {canDelete && (
            <button
              type="button"
              role="menuitem"
              tabIndex={-1}
              className={`${itemClass} bg-red-50 text-red-700 hover:bg-red-600 hover:text-white focus-visible:bg-red-600 focus-visible:text-white`}
              onClick={() => {
                closeMenu();
                setConfirming(true);
              }}
            >
              <AdminIcon name="trash" size={15} />
              Delete
            </button>
          )}
        </div>
      )}

      {result && (
        <div className="max-w-xs text-left">
          <ActionMessage tone={toneFor(result)}>{result.message}</ActionMessage>
        </div>
      )}
      <ConfirmDialog
        open={confirming}
        title={`Delete "${name}"?`}
        confirmLabel="Yes, delete"
        danger
        busy={busy === "delete"}
        onConfirm={() => run("delete")}
        onClose={() => setConfirming(false)}
      >
        The product is removed from the website and cannot be brought back. Its pictures stay in the media library.
      </ConfirmDialog>
    </div>
  );
}

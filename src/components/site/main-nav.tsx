"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { NavItem } from "@/lib/data/menus";
import { Container } from "@/components/ui/container";
import { ArrowRightIcon, ChevronDownIcon, InfoIcon, NavIcon } from "@/components/ui/icons";
import { buttonClasses } from "@/components/ui/button";

/**
 * Desktop navigation (sits inside the sticky header row).
 * Items with children open a floating panel under the header:
 *   picture cards on the left, icon lists on the right, "View all" bar below.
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

  const triggerClass = (active: boolean) =>
    `inline-flex h-11 items-center gap-1.5 rounded-[var(--radius-control)] px-4 text-sm font-bold transition-colors ${
      active ? "bg-primary-soft text-primary" : "text-foreground hover:bg-surface hover:text-primary"
    }`;

  return (
    <nav ref={navRef} aria-label="Main">
      <ul className="flex items-center gap-1">
        {items.map((item) => {
          if (item.children.length === 0) {
            return item.href ? (
              <li key={item.id}>
                <Link href={item.href} target={item.newTab ? "_blank" : undefined} className={triggerClass(false)}>
                  {item.label}
                </Link>
              </li>
            ) : null;
          }

          const isOpen = openId === item.id;
          const panelId = `nav-panel-${item.id}`;

          // No `relative` here: the panel is positioned against the whole header.
          return (
            <li
              key={item.id}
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
                className={triggerClass(isOpen)}
              >
                {item.label}
                <ChevronDownIcon size={16} className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>

              <MenuPanel id={panelId} item={item} open={isOpen} onNavigate={close} />
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Splits a drop-down's children into picture-card groups and icon-list groups. */
function splitGroups(item: NavItem) {
  const cards: NavItem[] = [];
  const lists: { id: string; heading: string | null; links: NavItem[] }[] = [];
  const looseLinks: NavItem[] = [];

  for (const child of item.children) {
    if (child.children.length === 0) {
      looseLinks.push(child); // a link placed directly under the trigger
    } else if (child.children.some((link) => link.image)) {
      cards.push(...child.children);
    } else {
      lists.push({ id: child.id, heading: child.label, links: child.children });
    }
  }
  if (looseLinks.length > 0) lists.unshift({ id: `${item.id}-links`, heading: null, links: looseLinks });
  return { cards, lists };
}

const ICON_TONES = ["bg-primary-soft text-primary", "bg-secondary-soft text-primary"];

function IconTile({ name, index, size = "md" }: { name: string | null; index: number; size?: "sm" | "md" }) {
  if (!name) return null;
  const box = size === "sm" ? "size-7 rounded-lg" : "size-10 rounded-xl";
  return (
    <span className={`flex shrink-0 items-center justify-center ${box} ${ICON_TONES[index % ICON_TONES.length]}`}>
      <NavIcon icon={name} size={size === "sm" ? 15 : 20} />
    </span>
  );
}

type PanelProps = { id: string; item: NavItem; open: boolean; onNavigate: () => void };

function MenuPanel({ id, item, open, onNavigate }: PanelProps) {
  const { cards, lists } = splitGroups(item);
  const singleList = lists.length === 1;

  return (
    // pt-3 bridges the gap so the mouse can travel from the button to the panel.
    <div id={id} hidden={!open} className="absolute inset-x-0 top-full z-50 pt-3">
      <Container>
        <div className="rounded-[1.25rem] border border-line bg-background p-6 shadow-2xl shadow-black/10">
          <div className="flex gap-8">
            {cards.length > 0 && (
              <ul className="grid flex-[1.25] grid-cols-2 gap-5">
                {cards.map((card, i) => (
                  <li key={card.id}>
                    <PictureCard item={card} index={i} onNavigate={onNavigate} />
                  </li>
                ))}
              </ul>
            )}

            {lists.length > 0 && (
              <div className={`grid flex-1 gap-6 ${singleList ? "" : "grid-cols-2"}`}>
                {lists.map((group) => (
                  <div key={group.id}>
                    {group.heading && (
                      <p className="mb-3 px-2 text-xs font-bold tracking-wider text-muted uppercase">{group.heading}</p>
                    )}
                    <ul className={`grid gap-1 ${singleList ? "grid-cols-2" : ""}`}>
                      {group.links.map((link, i) => (
                        <li key={link.id}>
                          <ListLink item={link} index={i} onNavigate={onNavigate} />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>

          {(item.description || item.href) && (
            <div className="mt-6 flex items-center justify-between gap-6 border-t border-line pt-5">
              {item.description ? (
                <p className="flex items-center gap-2 text-sm text-muted">
                  <InfoIcon size={18} className="shrink-0" />
                  {item.description}
                </p>
              ) : (
                <span />
              )}
              {item.href && (
                <Link href={item.href} onClick={onNavigate} className={buttonClasses("primary", "md", "rounded-[var(--radius-control)]")}>
                  View {item.label.toLowerCase()}
                  <ArrowRightIcon size={16} />
                </Link>
              )}
            </div>
          )}
        </div>
      </Container>
    </div>
  );
}

function PictureCard({ item, index, onNavigate }: { item: NavItem; index: number; onNavigate: () => void }) {
  const body = (
    <>
      <div className="relative aspect-[2/1] overflow-hidden bg-surface">
        {item.image && (
          <Image
            src={item.image.src}
            alt={item.image.alt}
            fill
            sizes="320px"
            unoptimized={item.image.isSvg}
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}
      </div>
      <div className="p-4">
        {(item.eyebrow || item.icon) && (
          <p className="mb-2 flex items-center gap-2 text-xs font-bold tracking-wider text-muted uppercase">
            <IconTile name={item.icon} index={index} size="sm" />
            {item.eyebrow}
          </p>
        )}
        <p className="font-heading text-base font-bold text-foreground group-hover:text-primary">{item.label}</p>
        {item.description && <p className="mt-1 text-sm text-muted">{item.description}</p>}
      </div>
    </>
  );

  const className =
    "group block h-full overflow-hidden rounded-[var(--radius-card)] border border-line bg-background transition-shadow hover:shadow-lg";

  return item.href ? (
    <Link href={item.href} target={item.newTab ? "_blank" : undefined} onClick={onNavigate} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

function ListLink({ item, index, onNavigate }: { item: NavItem; index: number; onNavigate: () => void }) {
  if (!item.href) return null;
  return (
    <Link
      href={item.href}
      target={item.newTab ? "_blank" : undefined}
      onClick={onNavigate}
      className="group flex items-center gap-3 rounded-[var(--radius-control)] p-2 hover:bg-surface"
    >
      <IconTile name={item.icon} index={index} />
      <span>
        <span className="block text-sm font-bold text-foreground group-hover:text-primary">{item.label}</span>
        {item.description && <span className="mt-0.5 block text-xs text-muted">{item.description}</span>}
      </span>
    </Link>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type Modifier,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { ImageData } from "@/lib/data/media";
import type { ActionResult } from "@/lib/actions/result";
import {
  deleteCategory,
  deleteCollection,
  saveCategoryOrder,
  saveCollectionOrder,
  setCategoryVisible,
  setCollectionVisible,
} from "@/lib/actions/catalog";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ActionMessage, toneFor } from "./action-message";
import { AdminIcon } from "./admin-icons";
import { adminIconButton, adminPanel } from "./admin-table";
import { useAdminAction } from "./form-fields";

export interface SortableRow {
  id: string;
  name: string;
  /** Small grey line under the name, e.g. "/category/apparel · 20 products". */
  meta: string;
  isVisible: boolean;
  image?: ImageData | null;
  children?: SortableRow[];
}

type Kind = "category" | "collection";

const ACTIONS = {
  category: { remove: deleteCategory, setVisible: setCategoryVisible, base: "/admin/categories", noun: "category" },
  collection: { remove: deleteCollection, setVisible: setCollectionVisible, base: "/admin/collections", noun: "collection" },
} as const;

/** Rows only move up and down. */
const verticalOnly: Modifier = ({ transform }) => ({ ...transform, x: 0 });

const byName = (a: SortableRow, b: SortableRow) => a.name.localeCompare(b.name, "en", { sensitivity: "base" });

/**
 * Categories or collections list. Normal mode: on/off switch, Edit, Delete.
 * "Change order" mode: drag rows by their handle (mouse, touch, or keyboard:
 * Space to pick up, arrow keys to move, Space to drop). Subcategories only
 * move inside their own main category.
 */
export function CatalogSortableList({
  kind,
  rows: initialRows,
  canDelete,
  deleteNote,
  emptyText,
}: {
  kind: Kind;
  rows: SortableRow[];
  canDelete: boolean;
  deleteNote: string;
  emptyText: string;
}) {
  const [saved, setSaved] = useState(initialRows);
  const [rows, setRows] = useState(initialRows);
  const [ordering, setOrdering] = useState(false);
  const { result, setResult, busy, run } = useAdminAction();
  // Which main category's subcategories the second box shows.
  const [openId, setOpenId] = useState<string | null>(() => (initialRows.find((r) => (r.children ?? []).length > 0) ?? initialRows[0])?.id ?? null);
  const openRow = rows.find((r) => r.id === openId) ?? rows[0];
  const subBox = useRef<HTMLDivElement>(null);
  const showGroup = (id: string) => {
    setOpenId(id);
    requestAnimationFrame(() => subBox.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const changedLists = (): { parent_id: string | null; ids: string[] }[] => {
    const lists: { parent_id: string | null; ids: string[] }[] = [];
    const ids = (list: SortableRow[]) => list.map((r) => r.id);
    if (ids(rows).join() !== ids(saved).join()) lists.push({ parent_id: null, ids: ids(rows) });
    for (const row of rows) {
      const before = saved.find((r) => r.id === row.id)?.children ?? [];
      const now = row.children ?? [];
      if (now.length > 0 && ids(now).join() !== ids(before).join()) lists.push({ parent_id: row.id, ids: ids(now) });
    }
    return lists;
  };
  const changes = ordering ? changedLists() : [];

  const saveOrder = () => {
    const lists = changedLists();
    if (lists.length === 0) {
      setOrdering(false);
      return;
    }
    run(
      "order",
      async (): Promise<ActionResult> => {
        const save = kind === "category" ? saveCategoryOrder : saveCollectionOrder;
        const results = await Promise.all(lists.map((l) => save(l)));
        return results.find((r) => !r.ok && !r.notConnected) ?? results.find((r) => !r.ok) ?? results[0];
      },
      (r) => {
        if (r.ok) {
          setSaved(rows);
          setOrdering(false);
        }
      },
    );
  };

  const cancel = () => {
    setRows(saved);
    setOrdering(false);
    setResult(null);
  };

  const sortAll = () =>
    setRows((list) => [...list].sort(byName).map((r) => (r.children ? { ...r, children: [...r.children].sort(byName) } : r)));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {ordering ? (
          <>
            <p className="min-w-48 flex-1 text-sm text-muted">
              Drag the rows by their <span className="font-bold text-foreground">⠿</span> handle.
              {kind === "category" && " Subcategories stay inside their main category."}
            </p>
            <button type="button" onClick={sortAll} className={buttonClasses("ghost", "sm")}>
              Sort A–Z
            </button>
            <button type="button" onClick={cancel} disabled={busy === "order"} className={buttonClasses("outline", "sm")}>
              Cancel
            </button>
            <button type="button" onClick={saveOrder} disabled={busy === "order"} aria-busy={busy === "order"} className={buttonClasses("primary", "sm")}>
              {busy === "order" ? "Saving…" : changes.length ? "Save order" : "Done"}
            </button>
          </>
        ) : (
          <>
            <p className="min-w-48 flex-1 text-sm text-muted">Use the switch to show or hide a {ACTIONS[kind].noun} on the website.</p>
            {rows.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setOrdering(true);
                  setResult(null);
                }}
                className={buttonClasses("outline", "sm")}
              >
                ⇅ Change order
              </button>
            )}
          </>
        )}
      </div>
      {result && <ActionMessage tone={toneFor(result)}>{result.message}</ActionMessage>}

      {rows.length === 0 ? (
        <p className="rounded-[var(--radius-card)] border border-dashed border-line bg-background px-4 py-8 text-center text-sm text-muted">{emptyText}</p>
      ) : kind === "collection" ? (
        <Panel ordering={ordering}>
          <SortableList ids={rows.map((r) => r.id)} enabled={ordering} onMove={(from, to) => setRows((list) => arrayMove(list, from, to))} className={listClass}>
            {rows.map((row) => (
              <SortableItem key={row.id} id={row.id} enabled={ordering} label={row.name}>
                {(handle) => <Row row={row} kind={kind} sub={false} handle={handle} ordering={ordering} canDelete={canDelete} deleteNote={deleteNote} />}
              </SortableItem>
            ))}
          </SortableList>
        </Panel>
      ) : (
        <>
          {/* Box 1: main categories only */}
          <Panel ordering={ordering} title={`Main categories (${rows.length})`}>
            <SortableList ids={rows.map((r) => r.id)} enabled={ordering} onMove={(from, to) => setRows((list) => arrayMove(list, from, to))} className={listClass}>
              {rows.map((row) => (
                <SortableItem key={row.id} id={row.id} enabled={ordering} label={row.name}>
                  {(handle) => (
                    <Row
                      row={row}
                      kind={kind}
                      sub={false}
                      handle={handle}
                      ordering={ordering}
                      canDelete={canDelete}
                      deleteNote={deleteNote}
                      extra={
                        <button
                          type="button"
                          onClick={() => showGroup(row.id)}
                          className={`mt-1 inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-xs font-bold ${
                            openRow?.id === row.id ? "border-primary bg-primary text-on-primary" : "border-line text-primary hover:border-primary"
                          }`}
                          aria-controls="subcategories-box"
                        >
                          Subcategories ({row.children?.length ?? 0})
                        </button>
                      }
                    />
                  )}
                </SortableItem>
              ))}
            </SortableList>
          </Panel>

          {/* Box 2: the subcategories of one main category at a time */}
          {openRow && (
            <div ref={subBox} id="subcategories-box" className="scroll-mt-32">
              <Panel
                ordering={ordering}
                title={`Subcategories of ${openRow.name} (${openRow.children?.length ?? 0})`}
                tabs={
                  <div role="tablist" aria-label="Main category" className="-mx-1 mb-3 flex gap-1 overflow-x-auto px-1 pb-1">
                    {rows.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        role="tab"
                        aria-selected={openRow.id === r.id}
                        onClick={() => setOpenId(r.id)}
                        className={`shrink-0 rounded-[4px] border px-3 py-1.5 text-sm font-bold whitespace-nowrap ${
                          openRow.id === r.id ? "border-primary bg-primary text-on-primary" : "border-line bg-background text-primary hover:border-primary"
                        }`}
                      >
                        {r.name} <span className="font-normal opacity-80">({r.children?.length ?? 0})</span>
                      </button>
                    ))}
                  </div>
                }
              >
                {(openRow.children ?? []).length === 0 ? (
                  <p className="border border-t-0 border-line px-4 py-8 text-center text-sm text-muted">
                    {openRow.name} has no subcategories yet. Click “Add category” and choose {openRow.name} as its main category.
                  </p>
                ) : (
                  <SortableList
                    key={openRow.id}
                    ids={(openRow.children ?? []).map((c) => c.id)}
                    enabled={ordering}
                    onMove={(from, to) =>
                      setRows((list) => list.map((r) => (r.id === openRow.id && r.children ? { ...r, children: arrayMove(r.children, from, to) } : r)))
                    }
                    className={listClass}
                  >
                    {(openRow.children ?? []).map((child) => (
                      <SortableItem key={child.id} id={child.id} enabled={ordering} label={child.name}>
                        {(h) => <Row row={child} kind={kind} sub={false} handle={h} ordering={ordering} canDelete={canDelete} deleteNote={deleteNote} />}
                      </SortableItem>
                    ))}
                  </SortableList>
                )}
              </Panel>
            </div>
          )}
        </>
      )}
    </div>
  );
}

const listClass = "divide-y divide-line border border-t-0 border-line";

/** White box with an optional title and tabs, and the blue "Name | On website | Action" header row. */
function Panel({ ordering, title, tabs, children }: { ordering: boolean; title?: string; tabs?: ReactNode; children: ReactNode }) {
  return (
    <section className={`${adminPanel} p-4 ${ordering ? "ring-2 ring-primary" : ""}`} aria-label={title}>
      {title && <h2 className="mb-3 font-heading text-lg font-light text-primary">{title}</h2>}
      {tabs}
      <div className="flex items-center gap-3 bg-primary py-2.5 pr-4 pl-4 text-sm font-bold text-on-primary" aria-hidden="true">
        <span className="flex-1">Name</span>
        {!ordering && (
          <span className="flex gap-1">
            <span className="w-28">On website</span>
            <span className="w-20 text-center">Action</span>
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

/** One list with its own drag area, so items cannot be dropped into another list. */
function SortableList({
  ids,
  enabled,
  onMove,
  className,
  children,
}: {
  ids: string[];
  enabled: boolean;
  onMove: (from: number, to: number) => void;
  className?: string;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from >= 0 && to >= 0) onMove(from, to);
  };
  const list = <ul className={className}>{children}</ul>;
  if (!enabled) return list;
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[verticalOnly]}
      onDragEnd={onDragEnd}
      accessibility={{
        screenReaderInstructions: { draggable: "To move a row, press Space. Use the arrow keys to move it, Space to drop it, or Escape to cancel." },
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {list}
      </SortableContext>
    </DndContext>
  );
}

type Handle = ReactNode;

function SortableItem({
  id,
  enabled,
  label,
  className = "",
  children,
}: {
  id: string;
  enabled: boolean;
  label: string;
  className?: string;
  children: (handle: Handle) => ReactNode;
}) {
  if (!enabled) return <li className={className}>{children(null)}</li>;
  return (
    <DraggableItem id={id} label={label} className={className}>
      {children}
    </DraggableItem>
  );
}

function DraggableItem({ id, label, className, children }: { id: string; label: string; className: string; children: (handle: Handle) => ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      aria-label={`Move ${label}`}
      className="flex size-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-[var(--radius-control)] text-lg text-muted hover:bg-primary-soft hover:text-primary active:cursor-grabbing"
    >
      ⠿
    </button>
  );
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`${className} relative bg-background ${isDragging ? "z-10 shadow-lg ring-2 ring-primary" : ""}`}
    >
      {children(handle)}
    </li>
  );
}

function Row({
  row,
  kind,
  sub,
  handle,
  ordering,
  canDelete,
  deleteNote,
  extra,
}: {
  row: SortableRow;
  kind: Kind;
  sub: boolean;
  handle: Handle;
  ordering: boolean;
  canDelete: boolean;
  deleteNote: string;
  /** Shown under the name, e.g. the "Subcategories (5)" button. */
  extra?: ReactNode;
}) {
  const a = ACTIONS[kind];
  const { result, busy, pending, run } = useAdminAction();
  const [visible, setVisible] = useState(row.isVisible);
  const [confirming, setConfirming] = useState(false);
  const [deletedMessage, setDeletedMessage] = useState<string | null>(null);
  const hasImage = row.image !== undefined;

  const toggle = () =>
    run("visible", () => a.setVisible({ id: row.id, is_visible: !visible }), (r) => {
      if (r.ok) setVisible(!visible);
    });

  if (deletedMessage) {
    return (
      <p className={`py-3 pr-4 text-sm text-muted ${sub ? "pl-12" : "pl-4"}`} role="status">
        {deletedMessage}
      </p>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-3 py-3 pr-4 hover:bg-primary-soft ${sub ? (ordering ? "pl-10" : "pl-12") : "pl-4"}`}>
      {ordering && handle}
      {hasImage && (
        <div className="relative size-10 shrink-0 overflow-hidden rounded-full border border-line bg-surface">
          {row.image && <Image src={row.image.src} alt="" fill sizes="40px" unoptimized={row.image.isSvg} className="object-contain p-1" />}
        </div>
      )}
      <div className={`min-w-40 flex-1 ${visible ? "" : "opacity-60"}`}>
        <Link href={`${a.base}/${row.id}`} className={`text-foreground hover:text-primary hover:underline ${sub ? "" : "font-bold"}`}>
          {row.name}
        </Link>
        <p className="text-xs text-muted">
          {row.meta}
          {!visible && <span className="ml-2 rounded-full bg-surface px-1.5 font-bold">Hidden</span>}
        </p>
        {!ordering && extra}
      </div>
      {!ordering && (
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              role="switch"
              aria-checked={visible}
              aria-label={`Show ${row.name} on the website`}
              onClick={toggle}
              disabled={pending}
              title={visible ? "Shown on the website" : "Hidden from the website"}
              className="group flex w-28 shrink-0 items-center gap-2 text-xs font-bold text-muted disabled:opacity-60"
            >
              <span
                className={`relative h-6 w-12 rounded-full text-white transition-colors ${visible ? "bg-emerald-500" : "bg-red-500"} ${busy === "visible" ? "animate-pulse" : ""}`}
              >
                <AdminIcon
                  name={visible ? "check" : "cross"}
                  size={14}
                  strokeWidth={3}
                  className={`absolute top-[5px] ${visible ? "left-1.5" : "right-1.5"}`}
                  aria-hidden="true"
                />
                <span className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform ${visible ? "translate-x-6" : ""}`} />
              </span>
              <span className="w-6 text-left">{visible ? "On" : "Off"}</span>
            </button>
            <div className="flex w-20 justify-center gap-1">
            <Link href={`${a.base}/${row.id}`} className={adminIconButton} title="Edit">
              <AdminIcon name="pencil" size={16} />
              <span className="sr-only">Edit {row.name}</span>
            </Link>
            {canDelete && (
              <button
                type="button"
                className={`${adminIconButton} hover:border-red-600 hover:text-red-600`}
                disabled={pending}
                onClick={() => setConfirming(true)}
                title="Delete"
              >
                <AdminIcon name="trash" size={16} />
                <span className="sr-only">Delete {row.name}</span>
              </button>
            )}
            </div>
          </div>
          {/* The switch itself shows when hiding/showing worked, so only problems get a message. */}
          {result && !result.ok && (
            <div className="max-w-sm">
              <ActionMessage tone={toneFor(result)}>{result.message}</ActionMessage>
            </div>
          )}
        </div>
      )}
      <ConfirmDialog
        open={confirming}
        title={`Delete the ${a.noun} "${row.name}"?`}
        confirmLabel="Yes, delete"
        danger
        busy={busy === "delete"}
        onConfirm={() =>
          run("delete", () => a.remove(row.id), (r) => {
            setConfirming(false);
            if (r.ok) setDeletedMessage(r.message);
          })
        }
        onClose={() => setConfirming(false)}
      >
        {deleteNote}
      </ConfirmDialog>
    </div>
  );
}

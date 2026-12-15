"use client";

import { useId, type ReactNode } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent, type Modifier } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { SECTION_TYPE_INFO, sectionSummary } from "@/lib/admin/section-types";
import type { SectionValue } from "@/lib/validation/page";
import { AdminIcon } from "./admin-icons";
import { adminIconButton, adminPanel } from "./admin-table";
import { OnOffSwitch } from "./on-off-switch";

/** Rows only move up and down. */
const verticalOnly: Modifier = ({ transform }) => ({ ...transform, x: 0 });

/**
 * The sections of a page, styled like the Categories list: drag a row by its
 * ⠿ handle to change the order, the switch shows or hides the section, and
 * the pencil opens its settings under the row. Changes are part of the form:
 * they reach the website when the page is saved / published.
 */
export function PageSectionList({
  blocks,
  errors,
  open,
  onToggleOpen,
  onMove,
  onToggleVisible,
  onRemove,
  renderBody,
}: {
  blocks: SectionValue[];
  errors: Record<string, string>;
  open: string[];
  onToggleOpen: (id: string) => void;
  onMove: (from: number, to: number) => void;
  onToggleVisible: (id: string) => void;
  onRemove: (id: string) => void;
  /** The section's settings, shown under the row when it is open. */
  renderBody: (block: SectionValue, index: number) => ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const dndId = useId();
  const ids = blocks.map((b) => b.id);
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from >= 0 && to >= 0) onMove(from, to);
  };

  return (
    <div className={`${adminPanel} overflow-hidden`}>
      <div className="admin-table-head flex items-center gap-3 py-2.5 pr-4 pl-4 text-sm font-semibold" aria-hidden="true">
        <span className="w-6" />
        <span className="flex-1">Section</span>
        <span className="w-28 text-center">On website</span>
        <span className="w-20 text-center">Action</span>
      </div>
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[verticalOnly]}
        onDragEnd={onDragEnd}
        accessibility={{
          screenReaderInstructions: { draggable: "To move a section, press Space. Use the arrow keys to move it, Space to drop it, or Escape to cancel." },
        }}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ol className="divide-y divide-line">
            {blocks.map((block, i) => (
              <SectionRow
                key={block.id}
                block={block}
                index={i}
                errors={errors}
                isOpen={open.includes(block.id)}
                onToggleOpen={onToggleOpen}
                onToggleVisible={onToggleVisible}
                onRemove={onRemove}
              >
                {renderBody(block, i)}
              </SectionRow>
            ))}
          </ol>
        </SortableContext>
      </DndContext>
    </div>
  );
}

function SectionRow({
  block,
  index: i,
  errors,
  isOpen,
  onToggleOpen,
  onToggleVisible,
  onRemove,
  children,
}: {
  block: SectionValue;
  index: number;
  errors: Record<string, string>;
  isOpen: boolean;
  onToggleOpen: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onRemove: (id: string) => void;
  children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const info = SECTION_TYPE_INFO[block.type];
  const summary = sectionSummary(block.type, block.props);
  const prefix = `blocks.${i}`;
  const errorCount = Object.keys(errors).filter((k) => k === prefix || k.startsWith(`${prefix}.`)).length;
  const sectionError = errors[`${prefix}.props`];
  const name = `Section ${i + 1} (${info.label}${summary ? `: ${summary}` : ""})`;

  return (
    <li
      ref={setNodeRef}
      id={`section-${block.id}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`scroll-mt-32 bg-background ${isDragging ? "relative z-10 shadow-lg ring-2 ring-primary" : ""} ${
        errorCount ? "bg-red-50/40" : ""
      }`}
    >
      <div className="flex flex-wrap items-center gap-3 py-3 pr-4 pl-4 hover:bg-primary-soft">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          className="flex w-6 cursor-move touch-none justify-center text-lg leading-none text-muted hover:text-primary"
          title="Drag to move"
          aria-label={`Move ${name}`}
        >
          ⠿
        </button>
        <button
          type="button"
          onClick={() => onToggleOpen(block.id)}
          aria-expanded={isOpen}
          aria-controls={`section-body-${block.id}`}
          className={`min-w-40 flex-1 text-left ${block.visible ? "" : "opacity-60"}`}
        >
          <span className="block font-bold text-foreground">
            {info.label}
            {errorCount > 0 && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">Needs attention</span>}
          </span>
          {summary && <span className="block truncate text-xs text-muted">{summary}</span>}
        </button>
        <OnOffSwitch
          on={block.visible}
          label={`Show ${name} on the page`}
          onToggle={() => onToggleVisible(block.id)}
          onTitle="Shown on the page (after you publish)"
          offTitle="Hidden from visitors (after you publish); its settings are kept"
        />
        <div className="flex w-20 justify-center gap-1">
          <button
            type="button"
            onClick={() => onToggleOpen(block.id)}
            className={`${adminIconButton} ${isOpen ? "border-primary text-primary" : ""}`}
            title={isOpen ? "Close settings" : "Edit"}
            aria-expanded={isOpen}
            aria-controls={`section-body-${block.id}`}
          >
            <AdminIcon name={isOpen ? "chevronDown" : "pencil"} size={16} className={isOpen ? "rotate-180" : ""} />
            <span className="sr-only">
              {isOpen ? "Close" : "Edit"} {name}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onRemove(block.id)}
            className={`${adminIconButton} hover:border-red-600 hover:text-red-600`}
            title="Remove"
          >
            <AdminIcon name="trash" size={16} />
            <span className="sr-only">Remove {name}</span>
          </button>
        </div>
      </div>
      {isOpen && (
        <div id={`section-body-${block.id}`} className="border-t border-line bg-surface/50 px-4 py-5 sm:pl-14">
          <p className="mb-4 text-xs text-muted">{info.description}</p>
          {sectionError && <p className="mb-4 text-sm font-bold text-red-700">{sectionError}</p>}
          {children}
        </div>
      )}
    </li>
  );
}

"use client";

import { useId } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent, type Modifier } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { SECTION_TYPE_INFO, sectionSummary } from "@/lib/admin/section-types";
import type { SectionValue } from "@/lib/validation/page";
import { AdminIcon } from "./admin-icons";
import { adminCols, adminIconButton, adminPanel } from "./admin-table";

const { th, td, col } = adminCols;
import { OnOffSwitch } from "./on-off-switch";

/** Rows only move up and down. */
const verticalOnly: Modifier = ({ transform }) => ({ ...transform, x: 0 });

/**
 * The sections of a page, styled like the Categories list: drag a row by its
 * ⠿ handle to change the order, the switch shows or hides the section, and
 * the pencil opens its settings on a screen of their own (SectionEditor).
 * Changes are part of the form:
 * they reach the website when the page is saved / published.
 */
export function PageSectionList({
  blocks,
  errors,
  onEdit,
  onMove,
  onToggleVisible,
  onRemove,
}: {
  blocks: SectionValue[];
  errors: Record<string, string>;
  onEdit: (id: string) => void;
  onMove: (from: number, to: number) => void;
  onToggleVisible: (id: string) => void;
  onRemove: (id: string) => void;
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
    <div className={`${adminPanel} p-4`}>
      <div className={adminCols.wrap}>
      <div className={adminCols.box}>
      <div className={adminCols.head} aria-hidden="true">
        <span className={`${th} ${col.handle}`} />
        <span className={`${th} ${col.num}`}>#</span>
        <span className={`${th} ${col.main}`}>Section</span>
        <span className={`${th} ${col.status}`}>On website</span>
        <span className={`${th} ${col.action}`}>Action</span>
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
          <ol className={adminCols.list}>
            {blocks.map((block, i) => (
              <SectionRow
                key={block.id}
                block={block}
                index={i}
                errors={errors}
                onEdit={onEdit}
                onToggleVisible={onToggleVisible}
                onRemove={onRemove}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      </div>
      </div>
    </div>
  );
}

function SectionRow({
  block,
  index: i,
  errors,
  onEdit,
  onToggleVisible,
  onRemove,
}: {
  block: SectionValue;
  index: number;
  errors: Record<string, string>;
  onEdit: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const info = SECTION_TYPE_INFO[block.type];
  const summary = sectionSummary(block.type, block.props);
  const prefix = `blocks.${i}`;
  const errorCount = Object.keys(errors).filter((k) => k === prefix || k.startsWith(`${prefix}.`)).length;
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
      <div className={adminCols.row}>
        <div className={`${td} ${col.handle}`}>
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
        </div>
        <div className={`${td} ${col.num} text-muted`}>{i + 1}</div>
        <div className={`${td} ${col.main}`}>
        <button
          type="button"
          onClick={() => onEdit(block.id)}
          className={`min-w-0 flex-1 text-left ${block.visible ? "" : "opacity-60"}`}
        >
          <span className="block font-bold text-foreground">
            {info.label}
            {errorCount > 0 && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">Needs attention</span>}
          </span>
          {summary && <span className="block truncate text-xs text-muted">{summary}</span>}
        </button>
        </div>
        <div className={`${td} ${col.status}`}>
        <OnOffSwitch
          on={block.visible}
          label={`Show ${name} on the page`}
          onToggle={() => onToggleVisible(block.id)}
          onTitle="Shown on the page (after you publish)"
          offTitle="Hidden from visitors (after you publish); its settings are kept"
        />
        </div>
        <div className={`${td} ${col.action} gap-1`}>
          <button
            type="button"
            onClick={() => onEdit(block.id)}
            className={adminIconButton}
            title="Edit"
          >
            <AdminIcon name="pencil" size={16} />
            <span className="sr-only">Edit {name}</span>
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
    </li>
  );
}

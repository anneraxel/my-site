"use client";

import { useId, useState } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent, type Modifier } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export interface SpecRow {
  label: string;
  value: string;
}

/** Rows only move up and down. */
const verticalOnly: Modifier = ({ transform }) => ({ ...transform, x: 0 });

let nextKey = 0;
const newKey = () => `spec-${++nextKey}`;

/**
 * "Product details" rows (e.g. Colours | 20 colours). Drag a row by its ⠿
 * handle (the cursor becomes a move cross) to change the order. Keyboard: Tab
 * to the handle, Space to pick up, arrow keys to move, Space to drop.
 */
export function SpecRows({
  specs,
  errors,
  onChange,
}: {
  specs: SpecRow[];
  errors: Record<string, string>;
  onChange: (specs: SpecRow[]) => void;
}) {
  // Stable keys so a row keeps its identity (and focus) while it moves.
  const [keys, setKeys] = useState<string[]>(() => specs.map(newKey));
  if (keys.length !== specs.length) {
    // The list was replaced from outside: start fresh keys (allowed while rendering).
    setKeys(specs.map(newKey));
  }

  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = keys.indexOf(String(active.id));
    const to = keys.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    setKeys(arrayMove(keys, from, to));
    onChange(arrayMove(specs, from, to));
  };

  const update = (i: number, patch: Partial<SpecRow>) => onChange(specs.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const remove = (i: number) => {
    setKeys(keys.filter((_, j) => j !== i));
    onChange(specs.filter((_, j) => j !== i));
  };
  const add = () => {
    setKeys([...keys, newKey()]);
    onChange([...specs, { label: "", value: "" }]);
  };

  return (
    <div className="space-y-3">
      {specs.length > 0 && (
        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[verticalOnly]}
          onDragEnd={onDragEnd}
          accessibility={{
            screenReaderInstructions: { draggable: "To move a detail, press Space. Use the arrow keys to move it, Space to drop it, or Escape to cancel." },
          }}
        >
          <SortableContext items={keys} strategy={verticalListSortingStrategy}>
            <ul className="space-y-2">
              {specs.map((s, i) => (
                <Row key={keys[i] ?? i} id={keys[i] ?? String(i)} index={i} spec={s} errors={errors} onUpdate={update} onRemove={remove} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
      <button type="button" onClick={add} className="text-sm font-bold text-primary hover:underline">
        + Add detail
      </button>
    </div>
  );
}

function Row({
  id,
  index: i,
  spec,
  errors,
  onUpdate,
  onRemove,
}: {
  id: string;
  index: number;
  spec: SpecRow;
  errors: Record<string, string>;
  onUpdate: (i: number, patch: Partial<SpecRow>) => void;
  onRemove: (i: number) => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const field = (key: string) =>
    `h-9 w-full rounded-[var(--radius-control)] border bg-background px-2 text-sm ${errors[key] ? "border-red-600" : "border-line"}`;
  const error = (key: string) =>
    errors[key] ? (
      <p id={`${key}-error`} className="mt-1 text-xs font-bold text-red-700">
        {errors[key]}
      </p>
    ) : null;
  const name = spec.label || `detail ${i + 1}`;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative grid grid-cols-[auto_1fr_2fr_auto] items-start gap-2 rounded-[var(--radius-control)] ${
        isDragging ? "z-10 bg-background shadow-lg ring-2 ring-primary" : ""
      }`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`Move ${name}`}
        title="Drag to move"
        className="flex h-9 w-8 cursor-move touch-none items-center justify-center rounded-[var(--radius-control)] text-lg text-muted hover:bg-primary-soft hover:text-primary active:cursor-grabbing"
      >
        ⠿
      </button>
      <div>
        <input
          value={spec.label}
          onChange={(e) => onUpdate(i, { label: e.target.value })}
          placeholder="e.g. Material"
          aria-label={`Detail ${i + 1} name`}
          aria-invalid={errors[`specs.${i}.label`] ? true : undefined}
          aria-describedby={errors[`specs.${i}.label`] ? `specs.${i}.label-error` : undefined}
          className={field(`specs.${i}.label`)}
        />
        {error(`specs.${i}.label`)}
      </div>
      <div>
        <input
          value={spec.value}
          onChange={(e) => onUpdate(i, { value: e.target.value })}
          placeholder="e.g. 100% cotton"
          aria-label={`Detail ${i + 1} value`}
          aria-invalid={errors[`specs.${i}.value`] ? true : undefined}
          aria-describedby={errors[`specs.${i}.value`] ? `specs.${i}.value-error` : undefined}
          className={field(`specs.${i}.value`)}
        />
        {error(`specs.${i}.value`)}
      </div>
      <button
        type="button"
        onClick={() => onRemove(i)}
        className="flex h-9 w-8 items-center justify-center rounded text-lg leading-none text-muted hover:bg-red-50 hover:text-red-700"
        aria-label={`Remove ${name}`}
        title="Remove"
      >
        ×
      </button>
    </li>
  );
}

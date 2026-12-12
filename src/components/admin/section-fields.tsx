"use client";

import { useId, useState } from "react";
import type { FieldDef, Obj } from "@/lib/admin/section-types";
import type { SectionChoices } from "@/lib/data/admin";
import { NAV_ICON_NAMES } from "@/components/ui/icons";
import { CheckboxField, ImageField, SelectField, TextArea, TextField, type Errors } from "./form-fields";
import { RichTextEditor } from "./rich-text-editor";

interface Ctx {
  choices: SectionChoices;
  errors: Errors;
  /** The whole section's settings (some fields depend on them, e.g. the layout). */
  section: Obj;
  /** Changes whenever items are added, moved or removed, so formatted-text boxes redraw with the right text. */
  rev: number;
  onStructure: () => void;
}

const str = (v: unknown) => (typeof v === "string" ? v : "");
const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/** Draws the form fields for one object (a section, or one item of a list) from its field list. */
export function SectionFields({
  fields,
  value,
  onChange,
  path,
  ctx,
  columns = false,
}: {
  fields: FieldDef[];
  value: Obj;
  onChange: (next: Obj) => void;
  /** Error key prefix, e.g. "blocks.2.props". */
  path: string;
  ctx: Ctx;
  /** Two fields per row on wider screens (for lists of short fields). */
  columns?: boolean;
}) {
  return (
    <div className={columns ? "grid gap-4 sm:grid-cols-2" : "space-y-4"}>
      {fields
        .filter((f) => !f.showIf || f.showIf(value, ctx.section))
        .map((f) => (
          <Field key={f.key} def={f} value={value[f.key]} set={(v) => onChange({ ...value, [f.key]: v })} path={`${path}.${f.key}`} ctx={ctx} />
        ))}
    </div>
  );
}

function Field({ def, value, set, path, ctx }: { def: FieldDef; value: unknown; set: (v: unknown) => void; path: string; ctx: Ctx }) {
  const error = ctx.errors[path];
  switch (def.kind) {
    case "text":
      return def.rows ? (
        <TextArea label={def.label} value={str(value)} onChange={set} rows={def.rows} maxLength={def.max} hint={def.hint} error={error} placeholder={def.placeholder} />
      ) : (
        <TextField label={def.label} value={str(value)} onChange={set} maxLength={def.max} hint={def.hint} error={error} placeholder={def.placeholder} required={def.required} />
      );
    case "link":
      return <TextField label={def.label} value={str(value)} onChange={set} maxLength={500} hint={def.hint} error={error} placeholder="/contact" />;
    case "richtext":
      return <RichTextEditor key={`${path}@${ctx.rev}`} label={def.label} value={str(value)} onChange={set} hint={def.hint} error={error} />;
    case "number":
      return (
        <NumberField label={def.label} value={typeof value === "number" ? value : 0} onChange={set} min={def.min} max={def.max} step={def.step} hint={def.hint} error={error} />
      );
    case "checkbox":
      return <CheckboxField label={def.label} checked={value === true} onChange={set} hint={def.hint} />;
    case "select":
      return <SelectField label={def.label} value={str(value) || def.options[0].value} onChange={set} options={def.options} hint={def.hint} error={error} />;
    case "image":
      return (
        <ImageField
          label={def.label}
          value={str(value) || null}
          onChange={(id) => set(id ?? (def.required ? "" : null))}
          images={ctx.choices.images}
          hint={def.hint}
          error={error}
        />
      );
    case "icon":
      return (
        <SelectField
          label={def.label}
          value={str(value)}
          onChange={set}
          options={[{ value: "", label: "No icon" }, ...NAV_ICON_NAMES.map((n) => ({ value: n, label: n }))]}
          error={error}
        />
      );
    case "category":
      return (
        <SelectField
          label={def.label}
          value={str(value)}
          onChange={(v) => set(v || null)}
          options={[
            { value: "", label: "Choose a category…" },
            ...ctx.choices.categories.map((c) => ({ value: c.id, label: c.parentName ? `${c.parentName} › ${c.name}` : c.name })),
          ]}
          hint={def.hint}
          error={error ?? ctx.errors[path.replace(/\.category_id$/, "")]}
        />
      );
    case "collection":
      return (
        <SelectField
          label={def.label}
          value={str(value)}
          onChange={(v) => set(v || null)}
          options={[{ value: "", label: "Choose a collection…" }, ...ctx.choices.collections.map((c) => ({ value: c.id, label: c.name }))]}
          hint={def.hint}
          error={error ?? ctx.errors[path.replace(/\.tag_id$/, "")]}
        />
      );
    case "categories":
      return (
        <PickList
          label={def.label}
          hint={def.hint}
          error={error}
          options={ctx.choices.categories.map((c) => ({ id: c.id, label: c.parentName ? `${c.parentName} › ${c.name}` : c.name }))}
          selected={ids(value)}
          onChange={set}
        />
      );
    case "products":
      return (
        <PickList
          label={def.label}
          hint={def.hint ?? "Shown in the order you tick them."}
          error={error}
          options={ctx.choices.products.map((p) => ({ id: p.id, label: p.name }))}
          selected={ids(value)}
          onChange={set}
          searchable
        />
      );
    case "group": {
      const obj = (value && typeof value === "object" ? value : {}) as Obj;
      return (
        <fieldset className="rounded-[var(--radius-control)] border border-line p-4">
          <legend className="px-1 text-sm font-bold text-foreground">{def.label}</legend>
          {def.hint && <p className="mb-3 text-xs text-muted">{def.hint}</p>}
          <SectionFields fields={def.fields} value={obj} onChange={set} path={path} ctx={ctx} />
        </fieldset>
      );
    }
    case "list":
      return <ListField def={def} value={Array.isArray(value) ? (value as Obj[]) : []} set={set} path={path} ctx={ctx} />;
  }
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  hint,
  error,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  hint?: string;
  error?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-bold text-foreground">
        {label}
      </label>
      <input
        id={id}
        type="number"
        value={Number.isFinite(value) ? value : 0}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-more` : undefined}
        className={`mt-1 h-10 w-32 rounded-[var(--radius-control)] border bg-background px-3 text-sm ${error ? "border-red-600" : "border-line"}`}
      />
      <div id={`${id}-more`}>
        {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
        {error && <p className="mt-1 text-xs font-bold text-red-700">{error}</p>}
      </div>
    </div>
  );
}

/** Tick boxes for choosing several categories or products. */
function PickList({
  label,
  hint,
  error,
  options,
  selected,
  onChange,
  searchable,
}: {
  label: string;
  hint?: string;
  error?: string;
  options: { id: string; label: string }[];
  selected: string[];
  onChange: (ids: string[]) => void;
  searchable?: boolean;
}) {
  const [q, setQ] = useState("");
  const shown = q ? options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())) : options;
  return (
    <fieldset>
      <legend className="text-sm font-bold text-foreground">
        {label} <span className="font-normal text-muted">({selected.length} chosen)</span>
      </legend>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      {searchable && (
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter…"
          aria-label={`Filter ${label.toLowerCase()}`}
          className="mt-2 h-9 w-full max-w-xs rounded-[var(--radius-control)] border border-line bg-background px-3 text-sm"
        />
      )}
      <div className={`mt-2 max-h-60 overflow-y-auto rounded-[var(--radius-control)] border p-2 ${error ? "border-red-600" : "border-line"}`}>
        {shown.length === 0 && <p className="p-1 text-sm text-muted">Nothing matches.</p>}
        <ul className="grid gap-1 sm:grid-cols-2">
          {shown.map((o) => (
            <li key={o.id}>
              <label className="flex items-center gap-2 rounded px-1 py-0.5 text-sm text-foreground hover:bg-surface">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={selected.includes(o.id)}
                  onChange={(e) => onChange(e.target.checked ? [...selected, o.id] : selected.filter((x) => x !== o.id))}
                />
                {o.label}
              </label>
            </li>
          ))}
        </ul>
      </div>
      {error && <p className="mt-1 text-xs font-bold text-red-700">{error}</p>}
    </fieldset>
  );
}

function ListField({
  def,
  value,
  set,
  path,
  ctx,
}: {
  def: Extract<FieldDef, { kind: "list" }>;
  value: Obj[];
  set: (v: Obj[]) => void;
  path: string;
  ctx: Ctx;
}) {
  const change = (next: Obj[]) => {
    set(next);
    ctx.onStructure();
  };
  const move = (i: number, by: -1 | 1) => {
    const next = [...value];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    change(next);
  };
  const min = def.min ?? 0;
  const short = def.fields.every((f) => ["icon", "select", "number", "link", "checkbox"].includes(f.kind) || (f.kind === "text" && !f.rows));
  const btn = "rounded-full px-2.5 py-1 text-sm font-bold hover:bg-primary-soft disabled:opacity-30";
  const listError = ctx.errors[path];

  return (
    <fieldset>
      <legend className="text-sm font-bold text-foreground">
        {def.label} <span className="font-normal text-muted">({value.length} of up to {def.max})</span>
      </legend>
      {def.hint && <p className="mt-0.5 text-xs text-muted">{def.hint}</p>}
      {listError && <p className="mt-1 text-xs font-bold text-red-700">{listError}</p>}
      <ol className="mt-2 space-y-3">
        {value.map((item, i) => {
          const title = def.titleKey ? str(item[def.titleKey]).trim() : "";
          const name = `${def.itemLabel} ${i + 1}`;
          const hasError = Object.keys(ctx.errors).some((k) => k.startsWith(`${path}.${i}.`));
          return (
            <li key={`${ctx.rev}-${i}`} className={`rounded-[var(--radius-control)] border bg-surface/40 p-4 ${hasError ? "border-red-300" : "border-line"}`}>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <p className="min-w-0 flex-1 truncate text-sm font-bold text-foreground">
                  {name}
                  {title && <span className="font-normal text-muted">: {title}</span>}
                </p>
                <button type="button" className={`${btn} text-primary`} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${name} up`} title="Move up">
                  ↑
                </button>
                <button
                  type="button"
                  className={`${btn} text-primary`}
                  disabled={i === value.length - 1}
                  onClick={() => move(i, 1)}
                  aria-label={`Move ${name} down`}
                  title="Move down"
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={`${btn} text-red-700 hover:bg-red-50`}
                  disabled={value.length <= min}
                  onClick={() => change(value.filter((_, j) => j !== i))}
                  title={value.length <= min ? `Keep at least ${min}` : undefined}
                >
                  Remove<span className="sr-only"> {name}</span>
                </button>
              </div>
              <SectionFields
                fields={def.fields}
                value={item}
                onChange={(next) => set(value.map((x, j) => (j === i ? next : x)))}
                path={`${path}.${i}`}
                ctx={ctx}
                columns={short}
              />
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        onClick={() => change([...value, def.newItem()])}
        disabled={value.length >= def.max}
        className="mt-3 rounded-full border border-dashed border-primary px-4 py-1.5 text-sm font-bold text-primary hover:bg-primary-soft disabled:opacity-40"
      >
        + Add {def.itemLabel.toLowerCase()}
      </button>
    </fieldset>
  );
}

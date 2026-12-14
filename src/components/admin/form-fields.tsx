"use client";

import Image from "next/image";
import { useId, useState, useTransition, type ReactNode } from "react";
import type { ImageData } from "@/lib/data/media";
import type { ActionResult } from "@/lib/actions/result";
import { buttonClasses } from "@/components/ui/button";
import { ImagePickerDialog, useWithUploaded } from "./image-picker";

/** Shared admin form pieces: labelled fields with hints and error messages. */

export type Errors = Record<string, string>;

const box = (error?: string) =>
  `mt-1 w-full rounded-[var(--radius-control)] border bg-background px-3 text-sm font-normal text-foreground ${
    error ? "border-red-600" : "border-line"
  }`;

function useFieldIds(error?: string, hint?: string) {
  const id = useId();
  const describedBy = [error ? `${id}-error` : "", hint ? `${id}-hint` : ""].filter(Boolean).join(" ") || undefined;
  return { id, describedBy };
}

function Extras({ id, hint, error }: { id: string; hint?: ReactNode; error?: string }) {
  return (
    <>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs font-bold text-red-700">
          {error}
        </p>
      )}
    </>
  );
}

export function TextField({
  label,
  value,
  onChange,
  error,
  hint,
  required,
  placeholder,
  maxLength,
  type = "text",
  prefix,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  placeholder?: string;
  maxLength?: number;
  type?: "text" | "email" | "url" | "tel" | "color";
  prefix?: string;
  inputMode?: "numeric" | "decimal" | "text";
}) {
  const { id, describedBy } = useFieldIds(error, hint ? "x" : undefined);
  const input = (
    <input
      id={id}
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      maxLength={maxLength}
      inputMode={inputMode}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
      className={`${box(error)} h-10 ${prefix ? "mt-0 rounded-l-none" : ""} ${type === "color" ? "w-16 p-1" : ""}`}
    />
  );
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-bold text-foreground">
        {label} {required && <span className="text-red-700" aria-hidden="true">*</span>}
      </label>
      {prefix ? (
        <div className="mt-1 flex">
          <span className="flex h-10 items-center rounded-l-[var(--radius-control)] border border-r-0 border-line bg-surface px-2 text-xs text-muted">
            {prefix}
          </span>
          {input}
        </div>
      ) : (
        input
      )}
      <Extras id={id} hint={hint} error={error} />
    </div>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  error,
  hint,
  rows = 3,
  maxLength,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  hint?: ReactNode;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
}) {
  const { id, describedBy } = useFieldIds(error, hint ? "x" : undefined);
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-bold text-foreground">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${box(error)} py-2`}
      />
      <Extras id={id} hint={hint} error={error} />
    </div>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  error,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  error?: string;
  hint?: ReactNode;
}) {
  const { id, describedBy } = useFieldIds(error, hint ? "x" : undefined);
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-bold text-foreground">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`${box(error)} h-10`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Extras id={id} hint={hint} error={error} />
    </div>
  );
}

export function CheckboxField({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: ReactNode;
}) {
  return (
    <div>
      <label className="flex items-center gap-2 text-sm text-foreground">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-primary" />
        {label}
      </label>
      {hint && <p className="mt-1 ml-6 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** One picture chosen from the media library (or none). */
export function ImageField({
  label,
  value,
  onChange,
  images,
  hint,
  error,
}: {
  label: string;
  value: string | null;
  onChange: (id: string | null) => void;
  images: ImageData[];
  hint?: ReactNode;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const allImages = useWithUploaded(images);
  const chosen = allImages.find((i) => i.id === value) ?? null;
  return (
    <div>
      <p className="text-sm font-bold text-foreground">{label}</p>
      <div className="mt-1 flex items-center gap-3">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-[var(--radius-control)] border border-line bg-surface">
          {chosen ? (
            <Image src={chosen.src} alt="" fill sizes="80px" unoptimized={chosen.isSvg} className="object-contain" />
          ) : (
            <span className="flex size-full items-center justify-center text-xs text-muted">None</span>
          )}
        </div>
        <div className="flex flex-col items-start gap-1 text-sm">
          <button type="button" onClick={() => setOpen(true)} className="font-bold text-primary hover:underline">
            {chosen ? "Change picture" : "Choose picture"}
          </button>
          {chosen && (
            <button type="button" onClick={() => onChange(null)} className="font-bold text-red-700 hover:underline">
              Remove picture
            </button>
          )}
        </div>
      </div>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p className="mt-1 text-xs font-bold text-red-700">{error}</p>}
      <ImagePickerDialog
        open={open}
        images={images}
        selectedIds={value ? [value] : []}
        onPick={(img) => {
          onChange(img.id);
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

export function Card({ title, description, children }: { title?: string; description?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-4 overflow-hidden rounded-[var(--radius-card)] border border-line bg-background p-5 shadow-sm shadow-black/5">
      {(title || description) && (
        <div className="-mx-5 -mt-5 border-b border-line bg-surface px-5 py-3">
          {title && <h2 className="font-heading text-base font-bold text-primary">{title}</h2>}
          {description && <p className="text-xs text-muted">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

/**
 * Runs a server action with a loading state and keeps its answer.
 * `run(key, fn)`: `key` says which button is busy.
 */
export function useAdminAction() {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (key: string, action: () => Promise<ActionResult>, after?: (r: ActionResult) => void) => {
    setBusy(key);
    setResult(null);
    startTransition(async () => {
      try {
        const r = await action();
        setResult(r);
        after?.(r);
      } catch {
        setResult({ ok: false, message: "Something went wrong. Please try again." });
      } finally {
        setBusy(null);
      }
    });
  };
  return { result, setResult, busy, pending, run };
}

/** Save bar pinned to the bottom of the screen. */
export function SaveBar({
  result,
  errorCount,
  dirty,
  children,
}: {
  result: ActionResult | null;
  errorCount: number;
  dirty: boolean;
  children: ReactNode;
}) {
  const tone = result ? (result.ok ? "success" : result.notConnected ? "info" : "error") : errorCount > 0 ? "error" : null;
  const toneClass =
    tone === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : tone === "info"
        ? "border-amber-200 bg-amber-50 text-amber-900"
        : "border-red-200 bg-red-50 text-red-800";
  return (
    <div className="sticky bottom-3 z-30 mt-6 rounded-[var(--radius-card)] border border-line bg-background/95 px-4 py-3 shadow-lg shadow-black/10 backdrop-blur">
      <div className="flex flex-wrap items-center gap-3">
        <div aria-live="polite" className="min-w-0 flex-1">
          {tone ? (
            <p role={tone === "error" ? "alert" : "status"} className={`rounded-[var(--radius-control)] border px-4 py-3 text-sm ${toneClass}`}>
              {result ? result.message : "Please fix the highlighted fields."}
            </p>
          ) : (
            <p className="text-sm text-muted">{dirty ? "You have unsaved changes." : "No unsaved changes."}</p>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

export function PrimaryButton({ busy, busyLabel, children, onClick, disabled, type = "button" }: {
  busy: boolean;
  busyLabel: string;
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} aria-busy={busy} className={buttonClasses("primary", "md")}>
      {busy ? busyLabel : children}
    </button>
  );
}

/** Zod issues → { "path.to.field": "message" } */
export function errorsFrom(issues: { path: PropertyKey[]; message: string }[]): Errors {
  const out: Errors = {};
  for (const i of issues) out[i.path.map(String).join(".") || "form"] ??= i.message;
  return out;
}

"use client";

import { useEffect, useState, useTransition } from "react";
import { setProductSortOrder } from "@/lib/actions/products";

/**
 * The Sort number in the products list. Saves when you press Enter or click
 * elsewhere; Esc puts the old number back.
 */
export function ProductSortInput({ id, name, sortOrder }: { id: string; name: string; sortOrder: number }) {
  const [saved, setSaved] = useState(sortOrder);
  const [value, setValue] = useState(String(sortOrder));
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  // "Saved" disappears after a moment; problems stay until fixed.
  useEffect(() => {
    if (!message?.ok) return;
    const t = setTimeout(() => setMessage(null), 2000);
    return () => clearTimeout(t);
  }, [message]);

  const save = () => {
    const text = value.trim();
    if (text === String(saved)) {
      setMessage(null);
      return;
    }
    const n = Number(text);
    if (text === "" || !Number.isInteger(n) || n < 0 || n > 9999) {
      setMessage({ ok: false, text: "Whole number, 0–9999" });
      return;
    }
    startTransition(async () => {
      const r = await setProductSortOrder({ id, sortOrder: n });
      if (r.ok) {
        setSaved(n);
        setValue(String(n));
      }
      setMessage({ ok: r.ok, text: r.message });
    });
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <input
        type="number"
        inputMode="numeric"
        min={0}
        max={9999}
        step={1}
        value={value}
        disabled={pending}
        aria-label={`Sort number for ${name}`}
        aria-invalid={message && !message.ok ? true : undefined}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            save();
          } else if (e.key === "Escape") {
            setValue(String(saved));
            setMessage(null);
          }
        }}
        className={`h-8 w-16 border bg-background px-2 text-center text-sm text-foreground ${
          message && !message.ok ? "border-red-600" : "border-line"
        } ${pending ? "animate-pulse" : ""}`}
      />
      <span aria-live="polite" className={`text-xs whitespace-nowrap ${message?.ok ? "text-emerald-700" : "text-red-700"}`}>
        {pending ? <span className="text-muted">Saving…</span> : message?.text}
      </span>
    </div>
  );
}

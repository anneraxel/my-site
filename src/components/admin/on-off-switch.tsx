"use client";

import { AdminIcon } from "./admin-icons";

/** Green ✓ (on) / red ✗ (off) switch used in the admin lists, centred in its column. */
export function OnOffSwitch({
  on,
  label,
  busy = false,
  disabled = false,
  onToggle,
  onTitle = "Shown on the website",
  offTitle = "Hidden from the website",
  width = "w-28",
}: {
  on: boolean;
  /** What the switch controls, for screen readers, e.g. "Show Apparel on the website". */
  label: string;
  busy?: boolean;
  disabled?: boolean;
  onToggle: () => void;
  onTitle?: string;
  offTitle?: string;
  /** Width of the clickable area; w-28 lines the switch up under a column heading. */
  width?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      aria-busy={busy}
      onClick={onToggle}
      disabled={disabled}
      title={on ? onTitle : offTitle}
      className={`group flex ${width} shrink-0 items-center justify-center disabled:opacity-60`}
    >
      <span className={`relative h-6 w-12 rounded-full text-white transition-colors ${on ? "bg-emerald-500" : "bg-red-500"} ${busy ? "animate-pulse" : ""}`}>
        <AdminIcon name={on ? "check" : "cross"} size={14} strokeWidth={3} className={`absolute top-[5px] ${on ? "left-1.5" : "right-1.5"}`} />
        <span className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-6" : ""}`} />
      </span>
      <span className="sr-only">{busy ? "Saving…" : on ? "On" : "Off"}</span>
    </button>
  );
}

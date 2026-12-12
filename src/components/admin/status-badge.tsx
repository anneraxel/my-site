import type { ContentStatus } from "@/lib/types";

const STYLES: Record<ContentStatus, { label: string; className: string }> = {
  published: { label: "Published", className: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  draft: { label: "Draft", className: "bg-amber-50 text-amber-900 ring-amber-200" },
  archived: { label: "Archived", className: "bg-surface text-muted ring-line" },
};

/** Published / Draft / Archived label. */
export function StatusBadge({ status }: { status: ContentStatus }) {
  const s = STYLES[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold ring-1 ${s.className}`}>{s.label}</span>
  );
}

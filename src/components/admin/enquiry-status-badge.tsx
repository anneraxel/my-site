import type { EnquiryStatus } from "@/lib/types";
import { ENQUIRY_STATUS_LABELS } from "@/lib/validation/team";

const STYLES: Record<EnquiryStatus, string> = {
  new: "bg-sky-50 text-sky-800 ring-sky-200",
  in_progress: "bg-amber-50 text-amber-900 ring-amber-200",
  quoted: "bg-violet-50 text-violet-800 ring-violet-200",
  won: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  closed: "bg-surface text-muted ring-line",
  spam: "bg-red-50 text-red-700 ring-red-200",
};

export function EnquiryStatusBadge({ status }: { status: EnquiryStatus }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold ring-1 ${STYLES[status]}`}>
      {ENQUIRY_STATUS_LABELS[status]}
    </span>
  );
}

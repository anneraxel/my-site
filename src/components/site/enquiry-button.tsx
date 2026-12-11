"use client";

import Link from "next/link";
import { EnquiryIcon } from "@/components/ui/icons";
import { useEnquiryCount } from "@/lib/enquiry/cart-store";

/** Header link to the enquiry list, with a live count badge. */
export function EnquiryButton() {
  const count = useEnquiryCount();
  const label = count === 1 ? "1 product" : `${count} products`;

  return (
    <Link
      href="/enquiry"
      className="relative inline-flex h-11 items-center gap-2 rounded-full bg-secondary px-4 text-sm font-bold text-on-secondary transition hover:brightness-95"
      aria-label={`Enquiry list, ${label}`}
    >
      <EnquiryIcon size={20} />
      <span className="hidden sm:inline">Enquiry</span>
      <span
        className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs text-on-primary tabular-nums"
        aria-hidden="true"
      >
        {count}
      </span>
    </Link>
  );
}

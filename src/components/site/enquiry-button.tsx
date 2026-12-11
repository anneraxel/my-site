"use client";

import Link from "next/link";
import { CartIcon } from "@/components/ui/icons";
import { useEnquiryCount } from "@/lib/enquiry/cart-store";

/** Header link to the enquiry list, with a live count badge. */
export function EnquiryButton() {
  const count = useEnquiryCount();
  const label = count === 1 ? "1 product" : `${count} products`;

  return (
    <Link
      href="/enquiry"
      className="inline-flex h-12 items-center gap-2 rounded-[var(--radius-control)] bg-surface px-3 text-sm font-bold text-foreground transition-colors hover:bg-primary-soft hover:text-primary sm:px-4"
      aria-label={`Enquiry list, ${label}`}
    >
      <CartIcon size={20} />
      <span className="hidden sm:inline">Enquiry</span>
      <span
        className="flex h-6 min-w-6 items-center justify-center rounded-md bg-secondary px-1.5 text-xs text-on-secondary tabular-nums"
        aria-hidden="true"
      >
        {count}
      </span>
    </Link>
  );
}

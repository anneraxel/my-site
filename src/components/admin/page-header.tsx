import Link from "next/link";
import type { ReactNode } from "react";
import { adminTitle } from "./admin-table";

/** Coloured "Add …" button at the top right of admin list pages. */
export const adminAddButton =
  "inline-flex h-10 items-center gap-1.5 rounded-[4px] bg-emerald-500 px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-600";

/** Title, one-line explanation and an optional "Add" button for admin list pages. */
export function AdminPageHeader({
  title,
  description,
  addHref,
  addLabel,
  back,
}: {
  title: string;
  description?: ReactNode;
  addHref?: string;
  addLabel?: string;
  back?: { href: string; label: string };
}) {
  return (
    <div className="space-y-3">
      {back && (
        <Link href={back.href} className="text-sm font-bold text-primary hover:underline">
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className={adminTitle}>{title}</h1>
          {description && <p className="mt-1 text-muted">{description}</p>}
        </div>
        {addHref && (
          <Link href={addHref} className={adminAddButton}>
            + {addLabel}
          </Link>
        )}
      </div>
    </div>
  );
}

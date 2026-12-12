import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClasses } from "@/components/ui/button";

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
          <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">{title}</h1>
          {description && <p className="mt-1 text-muted">{description}</p>}
        </div>
        {addHref && (
          <Link href={addHref} className={buttonClasses("primary", "md")}>
            + {addLabel}
          </Link>
        )}
      </div>
    </div>
  );
}

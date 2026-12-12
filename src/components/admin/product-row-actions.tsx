"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteProduct, duplicateProduct, type ProductActionResult } from "@/lib/actions/products";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ActionMessage, toneFor } from "./action-message";

/** Edit / Duplicate / Delete for one product in the admin list. */
export function ProductRowActions({ id, name, canDelete }: { id: string; name: string; canDelete: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<ProductActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"duplicate" | "delete" | null>(null);

  const run = (kind: "duplicate" | "delete") => {
    setBusy(kind);
    setResult(null);
    startTransition(async () => {
      const r = kind === "duplicate" ? await duplicateProduct(id) : await deleteProduct(id);
      setResult(r);
      setBusy(null);
      setConfirming(false);
    });
  };

  const linkClass = "rounded-full px-3 py-1.5 text-sm font-bold hover:bg-primary-soft disabled:opacity-50";

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap justify-end gap-1">
        <Link href={`/admin/products/${id}`} className={`${linkClass} text-primary`}>
          Edit<span className="sr-only"> {name}</span>
        </Link>
        <button type="button" className={`${linkClass} text-primary`} onClick={() => run("duplicate")} disabled={pending}>
          {busy === "duplicate" ? "Duplicating…" : "Duplicate"}
          <span className="sr-only"> {name}</span>
        </button>
        {canDelete && (
          <button
            type="button"
            className={`${linkClass} text-red-700 hover:bg-red-50`}
            onClick={() => setConfirming(true)}
            disabled={pending}
          >
            Delete<span className="sr-only"> {name}</span>
          </button>
        )}
      </div>
      {result && (
        <div className="max-w-xs text-left">
          <ActionMessage tone={toneFor(result)}>{result.message}</ActionMessage>
        </div>
      )}
      <ConfirmDialog
        open={confirming}
        title={`Delete "${name}"?`}
        confirmLabel="Yes, delete"
        danger
        busy={busy === "delete"}
        onConfirm={() => run("delete")}
        onClose={() => setConfirming(false)}
      >
        The product is removed from the website and cannot be brought back. Its pictures stay in the media library.
      </ConfirmDialog>
    </div>
  );
}

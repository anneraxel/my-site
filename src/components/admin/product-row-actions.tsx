"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProduct, duplicateProduct, type ProductActionResult } from "@/lib/actions/products";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ActionMessage, toneFor } from "./action-message";
import { AdminIcon } from "./admin-icons";
import { adminIconButton } from "./admin-table";

/** Edit / Duplicate / Delete for one product in the admin list. */
export function ProductRowActions({ id, name, canDelete }: { id: string; name: string; canDelete: boolean }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<ProductActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"duplicate" | "delete" | null>(null);

  const run = (kind: "duplicate" | "delete") => {
    setBusy(kind);
    setResult(null);
    startTransition(async () => {
      const r = kind === "duplicate" ? await duplicateProduct(id) : await deleteProduct(id);
      if (r.ok && kind === "duplicate" && r.id) {
        router.push(`/admin/products/${r.id}`);
        return;
      }
      setResult(r);
      setBusy(null);
      setConfirming(false);
    });
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex justify-end gap-1">
        <Link href={`/admin/products/${id}`} className={adminIconButton} title="Edit">
          <AdminIcon name="pencil" size={16} />
          <span className="sr-only">Edit {name}</span>
        </Link>
        <button
          type="button"
          className={`${adminIconButton} ${busy === "duplicate" ? "animate-pulse" : ""}`}
          onClick={() => run("duplicate")}
          disabled={pending}
          title={busy === "duplicate" ? "Duplicating…" : "Duplicate"}
        >
          <AdminIcon name="copy" size={16} />
          <span className="sr-only">{busy === "duplicate" ? `Duplicating ${name}…` : `Duplicate ${name}`}</span>
        </button>
        {canDelete && (
          <button
            type="button"
            className={`${adminIconButton} hover:border-red-600 hover:text-red-600`}
            onClick={() => setConfirming(true)}
            disabled={pending}
            title="Delete"
          >
            <AdminIcon name="trash" size={16} />
            <span className="sr-only">Delete {name}</span>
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

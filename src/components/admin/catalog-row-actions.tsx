"use client";

import Link from "next/link";
import { useState } from "react";
import { deleteCategory, deleteCollection, moveCategory, moveCollection } from "@/lib/actions/catalog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ActionMessage, toneFor } from "./action-message";
import { useAdminAction } from "./form-fields";

const ACTIONS = {
  category: { move: moveCategory, remove: deleteCategory, base: "/admin/categories", noun: "category" },
  collection: { move: moveCollection, remove: deleteCollection, base: "/admin/collections", noun: "collection" },
} as const;

/** Edit / move up / move down / delete for one category or collection. */
export function CatalogRowActions({
  kind,
  id,
  name,
  isFirst,
  isLast,
  canDelete,
  deleteNote,
}: {
  kind: keyof typeof ACTIONS;
  id: string;
  name: string;
  isFirst: boolean;
  isLast: boolean;
  canDelete: boolean;
  deleteNote: string;
}) {
  const a = ACTIONS[kind];
  const { result, busy, pending, run } = useAdminAction();
  const [confirming, setConfirming] = useState(false);
  const btn = "rounded-full px-2.5 py-1 text-sm font-bold hover:bg-primary-soft disabled:opacity-30";

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap items-center justify-end gap-0.5">
        <button
          type="button"
          className={`${btn} text-primary`}
          disabled={isFirst || pending}
          onClick={() => run("up", () => a.move({ id, direction: "up" }))}
          aria-label={`Move ${name} up`}
          title="Move up"
        >
          ↑
        </button>
        <button
          type="button"
          className={`${btn} text-primary`}
          disabled={isLast || pending}
          onClick={() => run("down", () => a.move({ id, direction: "down" }))}
          aria-label={`Move ${name} down`}
          title="Move down"
        >
          ↓
        </button>
        <Link href={`${a.base}/${id}`} className={`${btn} text-primary`}>
          Edit<span className="sr-only"> {name}</span>
        </Link>
        {canDelete && (
          <button type="button" className={`${btn} text-red-700 hover:bg-red-50`} disabled={pending} onClick={() => setConfirming(true)}>
            Delete<span className="sr-only"> {name}</span>
          </button>
        )}
      </div>
      {result && (
        <div className="max-w-sm">
          <ActionMessage tone={toneFor(result)}>{result.message}</ActionMessage>
        </div>
      )}
      <ConfirmDialog
        open={confirming}
        title={`Delete the ${a.noun} "${name}"?`}
        confirmLabel="Yes, delete"
        danger
        busy={busy === "delete"}
        onConfirm={() => run("delete", () => a.remove(id), () => setConfirming(false))}
        onClose={() => setConfirming(false)}
      >
        {deleteNote}
      </ConfirmDialog>
    </div>
  );
}

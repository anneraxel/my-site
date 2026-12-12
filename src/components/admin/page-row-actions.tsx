"use client";

import Link from "next/link";
import { useState } from "react";
import { deletePage } from "@/lib/actions/pages";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ActionMessage, toneFor } from "./action-message";
import { useAdminAction } from "./form-fields";

/** Edit / delete for one page in the pages list. */
export function PageRowActions({ id, title, editHref, canDelete }: { id: string; title: string; editHref: string; canDelete: boolean }) {
  const { result, busy, pending, run } = useAdminAction();
  const [confirming, setConfirming] = useState(false);
  const btn = "rounded-full px-2.5 py-1 text-sm font-bold hover:bg-primary-soft disabled:opacity-30";
  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex items-center gap-0.5">
        <Link href={editHref} className={`${btn} text-primary`}>
          Edit<span className="sr-only"> {title}</span>
        </Link>
        {canDelete && (
          <button type="button" className={`${btn} text-red-700 hover:bg-red-50`} disabled={pending} onClick={() => setConfirming(true)}>
            Delete<span className="sr-only"> {title}</span>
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
        title={`Delete the page "${title}"?`}
        confirmLabel="Yes, delete"
        danger
        busy={busy === "delete"}
        onConfirm={() => run("delete", () => deletePage(id), () => setConfirming(false))}
        onClose={() => setConfirming(false)}
      >
        The page and all its sections will be deleted. Menu links to it stop working, so remove or change them in Menus &amp; footer.
      </ConfirmDialog>
    </div>
  );
}

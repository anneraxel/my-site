"use client";

import Link from "next/link";
import { useState } from "react";
import { deletePage } from "@/lib/actions/pages";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ActionMessage, toneFor } from "./action-message";
import { useAdminAction } from "./form-fields";
import { AdminIcon } from "./admin-icons";
import { adminIconButton } from "./admin-table";

/** Edit / delete for one page in the pages list. */
export function PageRowActions({ id, title, editHref, canDelete }: { id: string; title: string; editHref: string; canDelete: boolean }) {
  const { result, busy, pending, run } = useAdminAction();
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex items-center justify-end gap-1">
        <Link href={editHref} className={adminIconButton} title="Edit">
          <AdminIcon name="pencil" size={16} />
          <span className="sr-only">Edit {title}</span>
        </Link>
        {canDelete && (
          <button
            type="button"
            className={`${adminIconButton} hover:border-red-600 hover:text-red-600`}
            disabled={pending}
            onClick={() => setConfirming(true)}
            title="Delete"
          >
            <AdminIcon name="trash" size={16} />
            <span className="sr-only">Delete {title}</span>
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

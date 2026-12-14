"use client";

import { useState } from "react";
import type { AdminRedirect } from "@/lib/data/admin";
import { addRedirect, deleteRedirect } from "@/lib/actions/redirects";
import { redirectFormSchema, type RedirectFormValues } from "@/lib/validation/redirect";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ActionMessage, toneFor } from "./action-message";
import { AdminIcon } from "./admin-icons";
import { adminIconButton, adminPanel, adminTable, adminTableWrap } from "./admin-table";
import { Card, PrimaryButton, SelectField, TextField, errorsFrom, useAdminAction, type Errors } from "./form-fields";

const EMPTY: RedirectFormValues = { from_path: "", to_path: "", status_code: 301 };

/** Add a redirect, and the list of existing redirects with Delete. */
export function RedirectsManager({ redirects }: { redirects: AdminRedirect[] }) {
  const [values, setValues] = useState<RedirectFormValues>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [removing, setRemoving] = useState<AdminRedirect | null>(null);
  const add = useAdminAction();
  const del = useAdminAction();

  const set = (patch: Partial<RedirectFormValues>) => setValues((v) => ({ ...v, ...patch }));

  const submit = () => {
    const parsed = redirectFormSchema.safeParse(values);
    const errs = parsed.success ? {} : errorsFrom(parsed.error.issues);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      add.setResult({ ok: false, message: "Please fix the highlighted fields." });
      return;
    }
    add.run("add", () => addRedirect(values), (r) => {
      if (!r.ok && r.fieldErrors) setErrors(r.fieldErrors);
      if (r.ok) setValues(EMPTY);
    });
  };

  return (
    <div className="space-y-6">
      <Card title="Add a redirect" description="Send visitors (and Google) from an old address to a new one, e.g. after renaming a page.">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Old address" required value={values.from_path} onChange={(from_path) => set({ from_path })} placeholder="/old-page" maxLength={300} error={errors.from_path} />
            <TextField
              label="New address"
              required
              value={values.to_path}
              onChange={(to_path) => set({ to_path })}
              placeholder="/new-page or https://…"
              maxLength={500}
              error={errors.to_path}
            />
          </div>
          <SelectField
            label="Type"
            value={String(values.status_code)}
            onChange={(v) => set({ status_code: v === "302" ? 302 : 301 })}
            options={[
              { value: "301", label: "Permanent (recommended: Google moves the page to the new address)" },
              { value: "302", label: "Temporary (Google keeps the old address)" },
            ]}
          />
          <div className="flex flex-wrap items-center gap-3">
            <PrimaryButton type="submit" busy={add.busy === "add"} busyLabel="Adding…" disabled={add.pending}>
              Add redirect
            </PrimaryButton>
            {add.result && (
              <div className="min-w-0 flex-1">
                <ActionMessage tone={toneFor(add.result)}>{add.result.message}</ActionMessage>
              </div>
            )}
          </div>
        </form>
      </Card>

      <section aria-labelledby="redirects-title" className="space-y-3">
        <h2 id="redirects-title" className="font-heading text-lg font-bold text-foreground">
          Redirects ({redirects.length})
        </h2>
        {del.result && <ActionMessage tone={toneFor(del.result)}>{del.result.message}</ActionMessage>}
        {redirects.length === 0 ? (
          <p className="rounded-[var(--radius-card)] border border-dashed border-line bg-background px-4 py-8 text-center text-sm text-muted">No redirects yet.</p>
        ) : (
          <div className={adminPanel}>
            <div className={adminTableWrap}>
              <table className={`${adminTable.table} min-w-[36rem]`}>
                <thead>
                  <tr className={adminTable.headRow}>
                    <th scope="col" className={adminTable.th}>Old address</th>
                    <th scope="col" className={adminTable.th}>Goes to</th>
                    <th scope="col" className={adminTable.th}>Type</th>
                    <th scope="col" className={`${adminTable.th} w-px text-center`}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {redirects.map((r) => (
                    <tr key={r.id} className={adminTable.row}>
                      <td className={`${adminTable.td} font-bold break-all text-foreground`}>{r.fromPath}</td>
                      <td className={`${adminTable.td} break-all text-foreground`}>{r.toPath}</td>
                      <td className={`${adminTable.td} whitespace-nowrap text-muted`}>
                        {r.statusCode === 301 || r.statusCode === 308 ? "Permanent" : "Temporary"}
                      </td>
                      <td className={`${adminTable.td} text-center`}>
                        <button
                          type="button"
                          onClick={() => setRemoving(r)}
                          disabled={del.pending}
                          className={`${adminIconButton} hover:border-red-600 hover:text-red-600`}
                          title="Delete"
                        >
                          <AdminIcon name="trash" size={16} />
                          <span className="sr-only">Delete redirect from {r.fromPath}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={removing !== null}
        title={`Delete the redirect from ${removing?.fromPath ?? ""}?`}
        confirmLabel="Yes, delete"
        danger
        busy={del.busy === "delete"}
        onConfirm={() => removing && del.run("delete", () => deleteRedirect(removing.id), () => setRemoving(null))}
        onClose={() => setRemoving(null)}
      >
        Visitors using the old address will see a &quot;page not found&quot; message instead.
      </ConfirmDialog>
    </div>
  );
}

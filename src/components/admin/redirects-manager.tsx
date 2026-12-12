"use client";

import { useState } from "react";
import type { AdminRedirect } from "@/lib/data/admin";
import { addRedirect, deleteRedirect } from "@/lib/actions/redirects";
import { redirectFormSchema, type RedirectFormValues } from "@/lib/validation/redirect";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ActionMessage, toneFor } from "./action-message";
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
          <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-background shadow-sm shadow-black/5">
            {redirects.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <p className="min-w-0 flex-1 break-all text-sm text-foreground">
                  <span className="font-bold">{r.fromPath}</span> <span aria-hidden="true">→</span>
                  <span className="sr-only"> goes to </span> {r.toPath}
                </p>
                <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-bold text-muted">{r.statusCode === 301 || r.statusCode === 308 ? "Permanent" : "Temporary"}</span>
                <button
                  type="button"
                  onClick={() => setRemoving(r)}
                  disabled={del.pending}
                  className="rounded-full px-2.5 py-1 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-30"
                >
                  Delete<span className="sr-only"> redirect from {r.fromPath}</span>
                </button>
              </li>
            ))}
          </ul>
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

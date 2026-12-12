"use client";

import { useState } from "react";
import type { AdminUser } from "@/lib/data/admin";
import { APP_ROLES, ROLE_DESCRIPTIONS, ROLE_LABELS, type AppRole } from "@/lib/auth-roles";
import { changeUserRole, inviteUser, removeUser, setUserActive } from "@/lib/actions/users";
import { inviteUserSchema, type InviteUserValues } from "@/lib/validation/team";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ActionMessage, toneFor } from "./action-message";
import { Card, PrimaryButton, SelectField, TextField, errorsFrom, useAdminAction, type Errors } from "./form-fields";

const ROLE_OPTIONS = [...APP_ROLES].reverse().map((r) => ({ value: r, label: ROLE_LABELS[r] }));
const EMPTY: InviteUserValues = { email: "", full_name: "", role: "editor" };

type Pending = { kind: "role"; user: AdminUser; role: AppRole } | { kind: "active"; user: AdminUser; active: boolean } | { kind: "remove"; user: AdminUser };

/** Invite people, change roles, activate/deactivate and remove accounts (owner only). */
export function UsersManager({ users, myEmail }: { users: AdminUser[]; myEmail: string }) {
  const [invite, setInvite] = useState<InviteUserValues>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [confirm, setConfirm] = useState<Pending | null>(null);
  const inv = useAdminAction();
  const act = useAdminAction();

  const sendInvite = () => {
    const parsed = inviteUserSchema.safeParse(invite);
    const errs = parsed.success ? {} : errorsFrom(parsed.error.issues);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      inv.setResult({ ok: false, message: "Please fix the highlighted fields." });
      return;
    }
    inv.run("invite", () => inviteUser(invite), (r) => {
      if (!r.ok && r.fieldErrors) setErrors(r.fieldErrors);
      if (r.ok) setInvite(EMPTY);
    });
  };

  const doConfirmed = () => {
    if (!confirm) return;
    const c = confirm;
    act.run(
      "confirm",
      () =>
        c.kind === "role"
          ? changeUserRole({ id: c.user.id, role: c.role })
          : c.kind === "active"
            ? setUserActive({ id: c.user.id, is_active: c.active })
            : removeUser(c.user.id),
      () => setConfirm(null),
    );
  };

  const btn = "rounded-full px-2.5 py-1 text-sm font-bold disabled:opacity-30";

  return (
    <div className="space-y-6">
      <section className="rounded-[var(--radius-card)] border border-line bg-background p-4 text-sm shadow-sm shadow-black/5">
        <h2 className="font-bold text-foreground">What each role can do</h2>
        <ul className="mt-2 space-y-1 text-muted">
          {ROLE_OPTIONS.map((r) => (
            <li key={r.value}>
              <span className="font-bold text-foreground">{r.label}:</span> {ROLE_DESCRIPTIONS[r.value]}
            </li>
          ))}
        </ul>
      </section>

      <Card title="Invite someone" description="They get an email with a link to set their password.">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            sendInvite();
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField label="Name" required value={invite.full_name} onChange={(full_name) => setInvite((v) => ({ ...v, full_name }))} maxLength={120} error={errors.full_name} />
            <TextField label="Email" type="email" required value={invite.email} onChange={(email) => setInvite((v) => ({ ...v, email }))} maxLength={254} error={errors.email} />
            <SelectField label="Role" value={invite.role} onChange={(role) => setInvite((v) => ({ ...v, role: role as AppRole }))} options={ROLE_OPTIONS} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <PrimaryButton type="submit" busy={inv.busy === "invite"} busyLabel="Sending…" disabled={inv.pending}>
              Send invitation
            </PrimaryButton>
            {inv.result && (
              <div className="min-w-0 flex-1">
                <ActionMessage tone={toneFor(inv.result)}>{inv.result.message}</ActionMessage>
              </div>
            )}
          </div>
        </form>
      </Card>

      <section aria-labelledby="team-title" className="space-y-3">
        <h2 id="team-title" className="font-heading text-lg font-bold text-foreground">
          Team ({users.length})
        </h2>
        {act.result && <ActionMessage tone={toneFor(act.result)}>{act.result.message}</ActionMessage>}
        <ul className="divide-y divide-line rounded-[var(--radius-card)] border border-line bg-background shadow-sm shadow-black/5">
          {users.map((u) => {
            const isMe = u.email === myEmail;
            return (
              <li key={u.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-48 flex-1">
                  <p className="font-bold text-foreground">
                    {u.name}
                    {isMe && <span className="ml-2 rounded-full bg-primary-soft px-2 py-0.5 text-xs text-primary">You</span>}
                    {!u.isActive && <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-900 ring-1 ring-amber-200">No access</span>}
                  </p>
                  <p className="break-all text-xs text-muted">{u.email}</p>
                </div>
                {isMe ? (
                  <span className="text-sm text-muted">{ROLE_LABELS[u.role]} (you cannot change your own account)</span>
                ) : (
                  <div className="flex flex-wrap items-center gap-1">
                    <label className="sr-only" htmlFor={`role-${u.id}`}>
                      Role of {u.name}
                    </label>
                    <select
                      id={`role-${u.id}`}
                      value={u.role}
                      disabled={act.pending}
                      onChange={(e) => setConfirm({ kind: "role", user: u, role: e.target.value as AppRole })}
                      className="h-9 rounded-[var(--radius-control)] border border-line bg-background px-2 text-sm"
                    >
                      {ROLE_OPTIONS.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={act.pending}
                      onClick={() => setConfirm({ kind: "active", user: u, active: !u.isActive })}
                      className={`${btn} text-primary hover:bg-primary-soft`}
                    >
                      {u.isActive ? "Deactivate" : "Give access"}
                      <span className="sr-only"> {u.name}</span>
                    </button>
                    <button type="button" disabled={act.pending} onClick={() => setConfirm({ kind: "remove", user: u })} className={`${btn} text-red-700 hover:bg-red-50`}>
                      Remove<span className="sr-only"> {u.name}</span>
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <ConfirmDialog
        open={confirm !== null}
        title={
          !confirm
            ? ""
            : confirm.kind === "role"
              ? `Make ${confirm.user.name} ${ROLE_LABELS[confirm.role] === "Admin" ? "an" : "a"} ${ROLE_LABELS[confirm.role]}?`
              : confirm.kind === "active"
                ? confirm.active
                  ? `Give ${confirm.user.name} access?`
                  : `Deactivate ${confirm.user.name}?`
                : `Remove ${confirm.user.name}?`
        }
        confirmLabel={!confirm ? "OK" : confirm.kind === "remove" ? "Yes, remove" : confirm.kind === "active" && !confirm.active ? "Yes, deactivate" : "Yes, change"}
        danger={confirm?.kind === "remove" || (confirm?.kind === "active" && !confirm.active)}
        busy={act.busy === "confirm"}
        onConfirm={doConfirmed}
        onClose={() => setConfirm(null)}
      >
        {confirm?.kind === "role" && `${ROLE_LABELS[confirm.role]}s can: ${ROLE_DESCRIPTIONS[confirm.role]}`}
        {confirm?.kind === "active" &&
          (confirm.active ? "They can sign in and use the admin with their role." : "They can no longer sign in. Their changes and history are kept, and you can give access again later.")}
        {confirm?.kind === "remove" && "Their account is deleted. Their past changes stay in the activity log."}
      </ConfirmDialog>
    </div>
  );
}

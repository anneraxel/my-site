"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { EnquiryStatus } from "@/lib/types";
import { deleteEnquiry, updateEnquiry } from "@/lib/actions/enquiries";
import { ENQUIRY_STATUSES, ENQUIRY_STATUS_LABELS, enquiryUpdateSchema, type EnquiryUpdateValues } from "@/lib/validation/team";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ActionMessage, toneFor } from "./action-message";
import { Card, PrimaryButton, SelectField, TextArea, errorsFrom, useAdminAction, type Errors } from "./form-fields";

/** Status, person in charge and private notes for one enquiry, plus Delete. */
export function EnquiryEditor({
  initial,
  reference,
  assignees,
}: {
  initial: EnquiryUpdateValues;
  reference: string;
  assignees: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [confirming, setConfirming] = useState(false);
  const { result, setResult, busy, pending, run } = useAdminAction();
  const set = (patch: Partial<EnquiryUpdateValues>) => setValues((v) => ({ ...v, ...patch }));

  const save = () => {
    const parsed = enquiryUpdateSchema.safeParse(values);
    const errs = parsed.success ? {} : errorsFrom(parsed.error.issues);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setResult({ ok: false, message: "Please fix the highlighted fields." });
      return;
    }
    run("save", () => updateEnquiry(values), (r) => {
      if (!r.ok && r.fieldErrors) setErrors(r.fieldErrors);
    });
  };

  return (
    <Card title="Follow-up">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="space-y-4"
      >
        <SelectField
          label="Status"
          value={values.status}
          onChange={(v) => set({ status: v as EnquiryStatus })}
          options={ENQUIRY_STATUSES.map((s) => ({ value: s, label: ENQUIRY_STATUS_LABELS[s] }))}
        />
        <SelectField
          label="Who is handling it"
          value={values.assigned_to ?? ""}
          onChange={(v) => set({ assigned_to: v || null })}
          options={[{ value: "", label: "Nobody yet" }, ...assignees.map((a) => ({ value: a.id, label: a.name }))]}
        />
        <TextArea
          label="Private notes"
          rows={5}
          maxLength={10000}
          value={values.internal_notes}
          onChange={(internal_notes) => set({ internal_notes })}
          error={errors.internal_notes}
          hint="Only your team sees these, e.g. what was quoted and when you called."
        />
        <div className="flex flex-wrap items-center gap-2">
          <PrimaryButton type="submit" busy={busy === "save"} busyLabel="Saving…" disabled={pending}>
            Save
          </PrimaryButton>
          <button type="button" onClick={() => setConfirming(true)} disabled={pending} className={buttonClasses("ghost", "md", "text-red-700 hover:bg-red-50")}>
            Delete
          </button>
        </div>
        {result && <ActionMessage tone={toneFor(result)}>{result.message}</ActionMessage>}
      </form>
      <ConfirmDialog
        open={confirming}
        title={`Delete enquiry ${reference}?`}
        confirmLabel="Yes, delete"
        danger
        busy={busy === "delete"}
        onConfirm={() =>
          run("delete", () => deleteEnquiry(values.id), (r) => {
            setConfirming(false);
            if (r.ok) router.push("/admin/enquiries");
          })
        }
        onClose={() => setConfirming(false)}
      >
        The enquiry and the customer&apos;s details are deleted for good. To keep it but hide it from the inbox, set the status to Closed or Spam instead.
      </ConfirmDialog>
    </Card>
  );
}

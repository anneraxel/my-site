"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { deleteMedia, replaceMedia, updateMedia } from "@/lib/actions/media";
import { checkUploadFile, mediaDetailsSchema, type MediaDetailsValues } from "@/lib/validation/catalog";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Card, PrimaryButton, SaveBar, TextArea, TextField, errorsFrom, useAdminAction, type Errors } from "./form-fields";

/** Edit a picture's description and folder, replace its file, or delete it. */
export function MediaDetailsEditor({
  id,
  initial,
  usedIn,
}: {
  id: string;
  initial: MediaDetailsValues;
  usedIn: { label: string; href: string }[];
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [dirty, setDirty] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const replaceInput = useRef<HTMLInputElement>(null);
  const { result, setResult, busy, pending, run } = useAdminAction();

  const save = () => {
    const parsed = mediaDetailsSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(errorsFrom(parsed.error.issues));
      setResult({ ok: false, message: "Please fix the highlighted fields." });
      return;
    }
    setErrors({});
    run("save", () => updateMedia({ id, values }), (r) => r.ok && setDirty(false));
  };

  const replace = (file: File | undefined) => {
    if (!file) return;
    const problem = checkUploadFile(file);
    if (problem) return setResult({ ok: false, message: problem });
    const data = new FormData();
    data.set("id", id);
    data.set("file", file);
    run("replace", () => replaceMedia(data));
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="space-y-6"
    >
      <Card title="Description">
        <TextArea
          label="Describe the picture"
          rows={2}
          maxLength={300}
          value={values.alt_text}
          error={errors.alt_text}
          hint="Read aloud to blind visitors and used by Google. Describe what is in it, e.g. “Navy polo shirt with embroidered logo”."
          onChange={(alt_text) => {
            setValues((v) => ({ ...v, alt_text }));
            setDirty(true);
          }}
        />
        <TextField
          label="Folder"
          value={values.folder}
          error={errors.folder}
          hint="Helps you find pictures later, e.g. products, banners."
          onChange={(folder) => {
            setValues((v) => ({ ...v, folder: folder.toLowerCase() }));
            setDirty(true);
          }}
        />
      </Card>

      <Card title="Where it is used" description="A picture that is in use cannot be deleted.">
        {usedIn.length === 0 ? (
          <p className="text-sm text-muted">Not used anywhere.</p>
        ) : (
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {usedIn.map((u, i) => (
              <li key={i}>
                <Link href={u.href} className="text-primary hover:underline">
                  {u.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Replace the file" description="Upload a new version. Every page that uses this picture shows the new one.">
        <button type="button" onClick={() => replaceInput.current?.click()} disabled={pending} className={buttonClasses("outline", "sm")}>
          {busy === "replace" ? "Replacing…" : "Choose new file"}
        </button>
        <input
          ref={replaceInput}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/avif"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => replace(e.target.files?.[0])}
        />
      </Card>

      <SaveBar result={result} errorCount={Object.keys(errors).length} dirty={dirty}>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          disabled={pending}
          className={buttonClasses("ghost", "md", "text-red-700 hover:bg-red-50")}
        >
          Delete
        </button>
        <PrimaryButton type="submit" busy={busy === "save"} busyLabel="Saving…" disabled={pending}>
          Save
        </PrimaryButton>
      </SaveBar>

      <ConfirmDialog
        open={confirming}
        title="Delete this picture?"
        confirmLabel="Yes, delete"
        danger
        busy={busy === "delete"}
        onConfirm={() =>
          run("delete", () => deleteMedia(id), (r) => {
            setConfirming(false);
            if (r.ok) router.push("/admin/media");
          })
        }
        onClose={() => setConfirming(false)}
      >
        {usedIn.length > 0
          ? `This picture is used in ${usedIn.length} ${usedIn.length === 1 ? "place" : "places"}, so it can't be deleted until you remove it there.`
          : "The picture is removed for good."}
      </ConfirmDialog>
    </form>
  );
}

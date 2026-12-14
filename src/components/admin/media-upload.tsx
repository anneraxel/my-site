"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { checkUploadFile, FOLDER_PATTERN } from "@/lib/validation/catalog";
import { buttonClasses } from "@/components/ui/button";
import { ActionMessage, toneFor } from "./action-message";
import { useAdminAction } from "./form-fields";
import { uploadPictures } from "./upload-pictures";

/** Drop or choose pictures to upload. Files are checked here and again on the server. */
export function MediaUpload({ folders }: { folders: string[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [folder, setFolder] = useState("general");
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const { result, busy, pending, run } = useAdminAction();
  const router = useRouter();

  const choose = (list: FileList | null) => {
    const picked = [...(list ?? [])];
    const problem = picked.map(checkUploadFile).find(Boolean) ?? null;
    setLocalError(problem);
    setFiles(problem ? [] : picked);
  };

  const upload = () => {
    if (files.length === 0) return setLocalError("Please choose at least one picture.");
    if (!FOLDER_PATTERN.test(folder)) return setLocalError("The folder name can only use small letters, numbers and dashes.");
    if (files.length > 20) return setLocalError("Please upload at most 20 pictures at a time.");
    run("upload", () => uploadPictures(files, folder), (r) => {
      if (r.ok) {
        setFiles([]);
        if (input.current) input.current.value = "";
      }
      router.refresh(); // show the new pictures in the library below
    });
  };

  return (
    <section className="space-y-3 rounded-[var(--radius-card)] border border-line bg-background p-5 shadow-sm shadow-black/5" aria-labelledby="upload-heading">
      <h2 id="upload-heading" className="font-heading text-base font-bold text-foreground">
        Upload pictures
      </h2>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          choose(e.dataTransfer.files);
        }}
        className={`rounded-[var(--radius-control)] border-2 border-dashed p-6 text-center ${dragging ? "border-primary bg-primary-soft" : "border-line"}`}
      >
        <p className="text-sm text-foreground">Drag pictures here, or</p>
        <button type="button" onClick={() => input.current?.click()} className={buttonClasses("outline", "sm", "mt-2")}>
          Choose pictures
        </button>
        <input
          ref={input}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/avif"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => choose(e.target.files)}
        />
        <p className="mt-2 text-xs text-muted">JPG, PNG, WebP, GIF, SVG or AVIF, up to 10 MB each. Large photos: about 2000 pixels wide is plenty.</p>
        {files.length > 0 && (
          <p className="mt-2 text-sm font-bold text-foreground">
            {files.length} {files.length === 1 ? "picture" : "pictures"} chosen: {files.map((f) => f.name).join(", ")}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-bold text-foreground">
          Folder
          <input
            list="media-folders"
            value={folder}
            onChange={(e) => setFolder(e.target.value.toLowerCase())}
            className="mt-1 block h-10 w-48 rounded-[var(--radius-control)] border border-line px-3 text-sm font-normal"
          />
          <datalist id="media-folders">
            {folders.map((f) => (
              <option key={f} value={f} />
            ))}
          </datalist>
        </label>
        <button type="button" onClick={upload} disabled={pending} aria-busy={busy === "upload"} className={buttonClasses("primary", "md")}>
          {busy === "upload" ? "Uploading…" : "Upload"}
        </button>
      </div>
      <div aria-live="polite">
        {localError && <ActionMessage tone="error">{localError}</ActionMessage>}
        {result && !localError && <ActionMessage tone={toneFor(result)}>{result.message}</ActionMessage>}
      </div>
    </section>
  );
}

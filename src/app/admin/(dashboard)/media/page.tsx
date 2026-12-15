import type { Metadata } from "next";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getAdminMedia, getMediaFolders } from "@/lib/data/admin";
import { buttonClasses } from "@/components/ui/button";
import { AdminPageHeader } from "@/components/admin/page-header";
import { MediaUpload } from "@/components/admin/media-upload";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Media library" };

/** /admin/media: every picture, with upload, search and folders. */
export default async function AdminMediaPage(props: PageProps<"/admin/media">) {
  const [, folders] = await Promise.all([requireRole("editor"), getMediaFolders()]);
  return (
    <div className="space-y-6">
      <AdminPageHeader title="Media library" description="All pictures used on your website. Click a picture to edit its description, replace it or delete it." />
      <MediaUpload folders={folders} />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-line/60" />}>
        <MediaGrid searchParams={props.searchParams} folders={folders} />
      </Suspense>
    </div>
  );
}

async function MediaGrid({ searchParams, folders }: Pick<PageProps<"/admin/media">, "searchParams"> & { folders: string[] }) {
  const raw = await searchParams;
  const q = typeof raw.q === "string" ? raw.q.slice(0, 100) : "";
  const folder = typeof raw.folder === "string" && folders.includes(raw.folder) ? raw.folder : "";
  const items = await getAdminMedia({ q, folder: folder || undefined });

  return (
    <section className="rounded-[var(--radius-card)] border border-line bg-background shadow-sm shadow-black/5" aria-label="Pictures">
      <Form action="/admin/media" role="search" className="flex flex-wrap items-end gap-3 border-b border-line p-4">
        <label className="min-w-48 flex-1 text-sm font-bold text-foreground">
          Search
          <input type="search" name="q" defaultValue={q} placeholder="File name or description" className="mt-1 h-10 w-full rounded-[var(--radius-control)] border border-line px-3 text-sm font-normal" />
        </label>
        <label className="text-sm font-bold text-foreground">
          Folder
          <select name="folder" defaultValue={folder} className="mt-1 block h-10 rounded-[var(--radius-control)] border border-line px-3 text-sm font-normal">
            <option value="">All folders</option>
            {folders.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={buttonClasses("outline", "sm", "h-10")}>
          Apply
        </button>
        {(q || folder) && (
          <Link href="/admin/media" className="h-10 px-2 text-sm leading-10 font-bold text-primary hover:underline">
            Clear
          </Link>
        )}
      </Form>
      <div className="px-4 pt-4">
        <p className="admin-table-head px-3 py-2.5 text-sm font-semibold" aria-live="polite">
          {items.length} {items.length === 1 ? "picture" : "pictures"}
          {(q || folder) && " found"}
        </p>
      </div>
      {items.length === 0 ? (
        <p className="p-10 text-center text-sm text-muted">No pictures match.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 2xl:grid-cols-8">
          {items.map((m) => (
            <li key={m.id}>
              <Link href={`/admin/media/${m.id}`} className="group block rounded-[var(--radius-control)] border border-line p-1.5 hover:border-primary">
                <span className="relative block aspect-square overflow-hidden rounded bg-surface">
                  <Image src={m.src} alt="" fill sizes="180px" unoptimized={m.isSvg} className="object-contain" />
                </span>
                <span className="mt-1 block truncate text-xs font-bold text-foreground">{m.fileName}</span>
                <span className="block truncate text-xs text-muted">
                  {m.folder} · {m.uses > 0 ? `used ${m.uses}×` : "not used"}
                </span>
                {!m.alt && <span className="block text-xs font-bold text-amber-800">No description</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

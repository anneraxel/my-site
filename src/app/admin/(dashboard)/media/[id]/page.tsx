import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { getAdminMediaItem } from "@/lib/data/admin";
import { idSchema } from "@/lib/validation/catalog";
import { AdminPageHeader } from "@/components/admin/page-header";
import { MediaDetailsEditor } from "@/components/admin/media-details-editor";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Picture" };

export default function MediaItemPage(props: PageProps<"/admin/media/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-line/60" />}>
      <MediaItem params={props.params} />
    </Suspense>
  );
}

const kb = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

async function MediaItem({ params }: Pick<PageProps<"/admin/media/[id]">, "params">) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [, item] = await Promise.all([requireRole("editor"), getAdminMediaItem(id)]);
  if (!item) notFound();
  return (
    <div className="space-y-6">
      <AdminPageHeader title={item.fileName} back={{ href: "/admin/media", label: "Media library" }} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-2">
          <div className="relative aspect-square overflow-hidden rounded-[var(--radius-card)] border border-line bg-background">
            <Image src={item.src} alt={item.alt} fill sizes="(min-width: 1024px) 480px, 100vw" unoptimized={item.isSvg} className="object-contain p-4" />
          </div>
          <p className="text-xs text-muted">
            {item.width && item.height ? `${item.width} × ${item.height} pixels · ` : ""}
            {kb(item.sizeBytes)} · {item.mimeType.replace("image/", "").toUpperCase()}
          </p>
        </div>
        <MediaDetailsEditor id={item.id} initial={{ alt_text: item.alt, folder: item.folder }} usedIn={item.usedIn} />
      </div>
    </div>
  );
}

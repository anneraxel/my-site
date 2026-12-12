import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { adminNavItemFor } from "@/lib/admin/nav";
import { AdminIcon } from "@/components/admin/admin-icons";

// Temporary page (replaced screen by screen during Phase 3), so it opts out of instant-navigation checks.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/admin/[section]">): Promise<Metadata> {
  const { section } = await params;
  return { title: adminNavItemFor(`/admin/${section}`)?.label ?? "Admin" };
}

/**
 * NOT BUILT YET: stand-in for admin screens that come in later Phase 3 steps.
 * Each screen gets its own folder when it is built, which replaces this page.
 */
export default async function ComingSoonPage({ params }: PageProps<"/admin/[section]">) {
  const { section } = await params;
  const item = adminNavItemFor(`/admin/${section}`);
  if (!item) notFound();
  await requireRole(item.minRole);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">{item.label}</h1>
      <div className="mt-6 rounded-[var(--radius-card)] border border-line bg-background p-8 text-center shadow-sm shadow-black/5">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
          <AdminIcon name={item.icon} size={26} />
        </span>
        <p className="mt-4 font-heading text-lg font-bold text-foreground">This screen is being built</p>
        <p className="mt-1 text-muted">It will be added in one of the next steps of Phase 3.</p>
        <Link href="/admin" className="mt-5 inline-block font-bold text-primary hover:underline">
          Back to the dashboard
        </Link>
      </div>
    </div>
  );
}

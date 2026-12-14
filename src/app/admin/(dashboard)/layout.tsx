import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireRole, roleAtLeast, ROLE_LABELS } from "@/lib/auth";
import { ADMIN_NAV, ADMIN_SHORTCUTS } from "@/lib/admin/nav";
import { getBranding } from "@/lib/data/settings";
import { signOut } from "@/lib/actions/admin-session";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminIcon } from "@/components/admin/admin-icons";

/** Signed-in admin area: sidebar, top bar, and the "not connected" notice. */
export default function DashboardLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <DashboardFrame>{children}</DashboardFrame>
    </Suspense>
  );
}

async function DashboardFrame({ children }: { children: React.ReactNode }) {
  const [session, { settings, logo }] = await Promise.all([requireRole("editor"), getBranding()]);

  // Only the links this role may use.
  const groups = ADMIN_NAV.map((g) => ({ ...g, items: g.items.filter((i) => roleAtLeast(session.role, i.minRole)) })).filter(
    (g) => g.items.length > 0,
  );
  const shortcuts = ADMIN_SHORTCUTS.filter((s) => roleAtLeast(session.role, s.minRole));

  const brand = (
    <Link href="/admin" className="flex items-center gap-2 font-heading text-lg font-bold">
      {logo ? (
        <span className="rounded-[var(--radius-control)] bg-white px-2 py-1">
          <Image src={logo.src} alt="" width={logo.width ?? 72} height={logo.height ?? 24} unoptimized={logo.isSvg} className="h-6 w-auto" />
        </span>
      ) : null}
      <span>{logo ? "Admin" : `${settings.site_name} Admin`}</span>
    </Link>
  );

  const topBar = (
    <>
      <p className="hidden rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-on-primary md:block">
        {/* PHASE 4 IN PROGRESS: remove once every admin screen reads and saves to Supabase. */}
        Being connected: products and picture uploads save for real; other screens don&apos;t save yet
      </p>
      <div className="ml-auto flex items-center gap-2 sm:gap-4">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden items-center gap-1.5 text-sm font-bold text-on-primary hover:underline sm:inline-flex"
        >
          View website <AdminIcon name="external" size={16} />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
        <div className="flex items-center gap-2 text-right leading-tight sm:border-l sm:border-white/25 sm:pl-4">
          <div>
            <p className="text-sm">
              <span className="hidden opacity-80 sm:inline">Welcome, </span>
              <span className="font-bold">{session.name}</span>
            </p>
            <p className="text-xs opacity-80">{ROLE_LABELS[session.role]}</p>
          </div>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15" aria-hidden="true">
            <AdminIcon name="user" size={18} />
          </span>
        </div>
        <form action={signOut}>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/40 px-3 py-2 text-sm font-bold text-on-primary hover:bg-white/10"
          >
            <AdminIcon name="logout" size={16} />
            <span className="hidden sm:inline">Sign out</span>
            <span className="sr-only sm:hidden">Sign out</span>
          </button>
        </form>
      </div>
    </>
  );

  return (
    <AdminShell brand={brand} groups={groups} shortcuts={shortcuts} topBar={topBar}>
      {children}
    </AdminShell>
  );
}

function AdminLoading() {
  return (
    <div className="flex min-h-screen bg-surface" aria-busy="true" aria-label="Loading">
      <div className="hidden w-64 border-r border-line bg-background lg:block">
        <div className="h-16 bg-primary" />
      </div>
      <div className="flex-1">
        <div className="h-16 bg-primary" />
        <div className="space-y-4 p-8">
        <div className="h-8 w-48 animate-pulse rounded bg-line" />
        <div className="h-32 animate-pulse rounded-[var(--radius-card)] bg-line" />
        </div>
      </div>
    </div>
  );
}

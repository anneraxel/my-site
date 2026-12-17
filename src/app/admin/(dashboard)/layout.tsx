import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireRole, roleAtLeast, ROLE_LABELS } from "@/lib/auth";
import { ADMIN_NAV, ADMIN_SHORTCUTS } from "@/lib/admin/nav";
import { getBranding } from "@/lib/data/settings";
import { getEnquiryStatusCounts } from "@/lib/data/admin";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminIcon } from "@/components/admin/admin-icons";
import { AdminUserMenu } from "@/components/admin/admin-user-menu";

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

  const isAdmin = roleAtLeast(session.role, "admin");
  const newEnquiries = isAdmin ? (await getEnquiryStatusCounts()).new : 0;
  const iconLink = "relative flex size-10 items-center justify-center rounded-full hover:bg-white/10";

  const topBar = (
    <>
      <Form action="/admin/search" role="search" className="hidden min-w-0 flex-1 sm:block sm:max-w-md">
        <label className="relative block">
          <span className="sr-only">Search the admin</span>
          <AdminIcon name="search" size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input
            type="search"
            name="q"
            maxLength={100}
            placeholder="Search products, pictures, pages…"
            className="h-10 w-full rounded-[4px] border-0 bg-white pr-3 pl-10 text-sm font-normal text-foreground placeholder:text-muted"
          />
        </label>
      </Form>
      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <Link href="/admin/search" className={`${iconLink} sm:hidden`} title="Search">
          <AdminIcon name="search" size={20} />
          <span className="sr-only">Search the admin</span>
        </Link>
        <a href="/" target="_blank" rel="noopener noreferrer" className={iconLink} title="View website">
          <AdminIcon name="globe" size={20} />
          <span className="sr-only">View website (opens in a new tab)</span>
        </a>
        {isAdmin && (
          <Link
            href="/admin/enquiries?status=new"
            className={iconLink}
            title={newEnquiries ? `${newEnquiries} new ${newEnquiries === 1 ? "enquiry" : "enquiries"}` : "No new enquiries"}
          >
            <AdminIcon name="bell" size={20} />
            {newEnquiries > 0 && (
              <span className="absolute top-1 right-1 flex min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[11px] leading-[18px] font-bold text-white">
                {newEnquiries > 99 ? "99+" : newEnquiries}
              </span>
            )}
            <span className="sr-only">
              {newEnquiries ? `${newEnquiries} new ${newEnquiries === 1 ? "enquiry" : "enquiries"}` : "No new enquiries"}
            </span>
          </Link>
        )}
        <span className="mx-1 hidden h-8 border-l border-white/25 sm:block" aria-hidden="true" />
        <AdminUserMenu name={session.name} email={session.email} role={ROLE_LABELS[session.role]} canSeeActivity={isAdmin} />
      </div>
    </>
  );

  const notice = (
    <p className="rounded-full bg-secondary-soft px-3 py-1 text-xs font-bold text-foreground">
      {/* PHASE 4 IN PROGRESS: remove once every admin screen reads and saves to Supabase. */}
      Being connected: products, categories, collections, pages, the homepage, menus and picture uploads save for real; other screens don&apos;t save yet
    </p>
  );

  return (
    <AdminShell brand={brand} groups={groups} shortcuts={shortcuts} topBar={topBar} notice={notice}>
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

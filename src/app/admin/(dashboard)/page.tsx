import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { ADMIN_NAV_ITEMS } from "@/lib/admin/nav";
import { getDashboardCounts } from "@/lib/data/admin";
import { AdminIcon } from "@/components/admin/admin-icons";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Dashboard" };

/** /admin: overview and shortcuts. */
export default async function DashboardPage(props: PageProps<"/admin">) {
  const [session, counts] = await Promise.all([requireRole("editor"), getDashboardCounts()]);

  const stats = [
    { label: "Products", value: counts.products.total, note: `${counts.products.published} published`, href: "/admin/products" },
    { label: "Categories", value: counts.categories, note: "incl. subcategories", href: "/admin/categories" },
    { label: "Collections", value: counts.collections, note: "e.g. Best Sellers", href: "/admin/collections" },
    { label: "Pictures", value: counts.media, note: "in the media library", href: "/admin/media" },
    { label: "Pages", value: counts.pages.total, note: `${counts.pages.published} published`, href: "/admin/pages" },
  ];

  const shortcuts = ADMIN_NAV_ITEMS.filter((i) => i.href !== "/admin" && roleAtLeast(session.role, i.minRole));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-light text-primary sm:text-3xl">Welcome, {session.name}</h1>
        <p className="mt-1 text-muted">Manage your products, pages and website settings here.</p>
      </div>

      <Suspense fallback={null}>
        <DeniedNotice searchParams={props.searchParams} />
      </Suspense>

      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">
          At a glance
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {stats.map((s) => (
            <li key={s.label}>
              <Link
                href={s.href}
                className="block rounded-[var(--radius-card)] border border-line bg-background p-5 shadow-sm shadow-black/5 transition-colors hover:border-primary"
              >
                <p className="text-sm font-bold text-muted">{s.label}</p>
                <p className="mt-1 font-heading text-3xl font-bold text-primary">{s.value}</p>
                <p className="mt-1 text-xs text-muted">{s.note}</p>
              </Link>
            </li>
          ))}
        </ul>
              </section>

      <section aria-labelledby="shortcuts-heading">
        <h2 id="shortcuts-heading" className="mb-3 font-heading text-xl font-bold text-foreground">
          Go to
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shortcuts.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="flex items-center gap-3 rounded-[var(--radius-card)] border border-line bg-background p-4 transition-colors hover:border-primary hover:bg-primary-soft"
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-secondary text-primary">
                  <AdminIcon name={item.icon} size={20} />
                </span>
                <span className="flex-1 font-bold text-foreground">{item.label}</span>
                {!item.built && <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-bold text-muted">Soon</span>}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Shown after requireRole() sent someone here from a page their role may not open. */
async function DeniedNotice({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const params = await searchParams;
  if (!params.denied) return null;
  return (
    <p role="alert" className="rounded-[var(--radius-control)] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      Your account does not have access to that page. Ask an Owner if you need it.
    </p>
  );
}

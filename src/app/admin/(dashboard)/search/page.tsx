import type { Metadata } from "next";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { z } from "zod";
import { requireRole, roleAtLeast } from "@/lib/auth";
import {
  getAdminCategories,
  getAdminCollections,
  getAdminEnquiries,
  getAdminMedia,
  getAdminPages,
  getAdminProducts,
  type AdminCategoryItem,
} from "@/lib/data/admin";
import { AdminPageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { EnquiryStatusBadge } from "@/components/admin/enquiry-status-badge";
import { adminPanel, adminTable, adminTableWrap } from "@/components/admin/admin-table";
import { buttonClasses } from "@/components/ui/button";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Search" };

const qSchema = z.string().trim().max(100).catch("");

/** /admin/search?q=…: the search box in the blue top bar looks through everything here. */
export default function AdminSearchPage(props: PageProps<"/admin/search">) {
  return (
    <div className="space-y-6">
      <AdminPageHeader title="Search" description="Results from products, categories, collections, pages, pictures and enquiries." />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-line/60" aria-label="Searching" />}>
        <Results searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

const MAX = 20;

async function Results({ searchParams }: Pick<PageProps<"/admin/search">, "searchParams">) {
  const raw = await searchParams;
  const q = qSchema.parse(typeof raw.q === "string" ? raw.q : "");
  const session = await requireRole("editor");

  const box = (
    <Form action="/admin/search" role="search" className={`${adminPanel} flex flex-wrap items-end gap-3 p-4`}>
      <label className="min-w-48 flex-1 text-sm font-bold text-foreground">
        Search for
        <input
          type="search"
          name="q"
          defaultValue={q}
          maxLength={100}
          placeholder="A product name, code, picture, page or customer"
          className="mt-1 h-10 w-full rounded-[var(--radius-control)] border border-line px-3 text-sm font-normal"
        />
      </label>
      <button type="submit" className={buttonClasses("outline", "sm", "h-10")}>
        Search
      </button>
    </Form>
  );

  if (!q) {
    return (
      <div className="space-y-6">
        {box}
        <p className="rounded-[var(--radius-card)] border border-dashed border-line bg-background px-4 py-10 text-center text-sm text-muted">Type a word to search.</p>
      </div>
    );
  }

  const seeEnquiries = roleAtLeast(session.role, "admin");
  const lower = q.toLowerCase();
  const [products, categoryTree, collections, pages, media, enquiries] = await Promise.all([
    getAdminProducts({ q }),
    getAdminCategories(),
    getAdminCollections(),
    getAdminPages(),
    getAdminMedia({ q }),
    seeEnquiries ? getAdminEnquiries({ q }) : Promise.resolve([]),
  ]);
  const flat = (list: AdminCategoryItem[]): AdminCategoryItem[] => list.flatMap((c) => [c, ...flat(c.children)]);
  const has = (...v: string[]) => v.some((x) => x.toLowerCase().includes(lower));
  const categories = flat(categoryTree).filter((c) => has(c.name, c.slug));
  const matchedCollections = collections.filter((c) => has(c.name, c.slug));
  const matchedPages = pages.filter((p) => has(p.title, p.slug, p.path));

  const total = products.length + categories.length + matchedCollections.length + matchedPages.length + media.length + enquiries.length;

  return (
    <div className="space-y-6">
      {box}
      <p className="text-sm text-muted" aria-live="polite">
        {total === 0 ? (
          <>
            Nothing found for <span className="font-bold text-foreground">“{q}”</span>. Try a shorter word or check the spelling.
          </>
        ) : (
          <>
            {total} {total === 1 ? "result" : "results"} for <span className="font-bold text-foreground">“{q}”</span>
          </>
        )}
      </p>

      {products.length > 0 && (
        <Group title="Products" count={products.length} moreHref={`/admin/products?q=${encodeURIComponent(q)}`}>
          {products.slice(0, MAX).map((p) => (
            <tr key={p.id} className={adminTable.row}>
              <td className={adminTable.td}>
                <div className="flex items-center gap-3">
                  <div className="relative size-10 shrink-0 overflow-hidden rounded border border-line bg-surface">
                    {p.cover && <Image src={p.cover.src} alt="" fill sizes="40px" unoptimized={p.cover.isSvg} className="object-contain" />}
                  </div>
                  <Link href={`/admin/products/${p.id}`} className="font-bold text-foreground hover:text-primary hover:underline">
                    {p.name}
                  </Link>
                </div>
              </td>
              <td className={`${adminTable.td} text-muted`}>{p.code || "No code"}</td>
              <td className={`${adminTable.td} w-px`}>
                <StatusBadge status={p.status} />
              </td>
            </tr>
          ))}
        </Group>
      )}

      {categories.length > 0 && (
        <Group title="Categories" count={categories.length}>
          {categories.slice(0, MAX).map((c) => (
            <SimpleRow key={c.id} href={`/admin/categories/${c.id}`} name={c.name} detail={`/category/${c.slug} · ${c.products} products`} hidden={!c.isVisible} />
          ))}
        </Group>
      )}

      {matchedCollections.length > 0 && (
        <Group title="Collections" count={matchedCollections.length}>
          {matchedCollections.slice(0, MAX).map((c) => (
            <SimpleRow key={c.id} href={`/admin/collections/${c.id}`} name={c.name} detail={`/collections/${c.slug} · ${c.products} products`} hidden={!c.isVisible} />
          ))}
        </Group>
      )}

      {matchedPages.length > 0 && (
        <Group title="Pages" count={matchedPages.length}>
          {matchedPages.slice(0, MAX).map((p) => (
            <tr key={p.id} className={adminTable.row}>
              <td className={adminTable.td}>
                <Link href={p.slug === "home" ? "/admin/homepage" : `/admin/pages/${p.id}`} className="font-bold text-foreground hover:text-primary hover:underline">
                  {p.title}
                </Link>
              </td>
              <td className={`${adminTable.td} text-muted`}>{p.path}</td>
              <td className={`${adminTable.td} w-px`}>
                <StatusBadge status={p.status} />
              </td>
            </tr>
          ))}
        </Group>
      )}

      {media.length > 0 && (
        <Group title="Pictures" count={media.length} moreHref={`/admin/media?q=${encodeURIComponent(q)}`}>
          {media.slice(0, MAX).map((m) => (
            <tr key={m.id} className={adminTable.row}>
              <td className={adminTable.td}>
                <div className="flex items-center gap-3">
                  <div className="relative size-10 shrink-0 overflow-hidden rounded border border-line bg-surface">
                    <Image src={m.src} alt="" fill sizes="40px" unoptimized={m.isSvg} className="object-contain" />
                  </div>
                  <Link href={`/admin/media/${m.id}`} className="font-bold break-all text-foreground hover:text-primary hover:underline">
                    {m.fileName}
                  </Link>
                </div>
              </td>
              <td className={`${adminTable.td} text-muted`}>{m.alt || "No description"}</td>
              <td className={`${adminTable.td} w-px whitespace-nowrap text-muted`}>{m.folder}</td>
            </tr>
          ))}
        </Group>
      )}

      {enquiries.length > 0 && (
        <Group title="Enquiries" count={enquiries.length} moreHref={`/admin/enquiries?q=${encodeURIComponent(q)}`}>
          {enquiries.slice(0, MAX).map((e) => (
            <tr key={e.id} className={adminTable.row}>
              <td className={adminTable.td}>
                <Link href={`/admin/enquiries/${e.id}`} className="font-bold text-foreground hover:text-primary hover:underline">
                  {e.reference}: {e.name}
                </Link>
                {e.company && <span className="text-muted"> · {e.company}</span>}
              </td>
              <td className={`${adminTable.td} text-muted`}>
                <span className="line-clamp-1">{e.preview}</span>
              </td>
              <td className={`${adminTable.td} w-px`}>
                <EnquiryStatusBadge status={e.status} />
              </td>
            </tr>
          ))}
        </Group>
      )}
    </div>
  );
}

function Group({ title, count, moreHref, children }: { title: string; count: number; moreHref?: string; children: ReactNode }) {
  return (
    <section className={adminPanel} aria-label={title}>
      <div className={adminTableWrap}>
        <table className={`${adminTable.table} min-w-[36rem]`}>
          <thead>
            <tr className={adminTable.headRow}>
              <th scope="col" colSpan={3} className={adminTable.th}>
                <span className="flex items-center justify-between gap-3">
                  <span>
                    {title} ({count})
                  </span>
                  {count > MAX && moreHref && (
                    <Link href={moreHref} className="text-sm font-normal underline">
                      See all {count}
                    </Link>
                  )}
                </span>
              </th>
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </section>
  );
}

function SimpleRow({ href, name, detail, hidden }: { href: string; name: string; detail: string; hidden: boolean }) {
  return (
    <tr className={adminTable.row}>
      <td className={adminTable.td}>
        <Link href={href} className="font-bold text-foreground hover:text-primary hover:underline">
          {name}
        </Link>
      </td>
      <td className={`${adminTable.td} text-muted`}>{detail}</td>
      <td className={`${adminTable.td} w-px whitespace-nowrap text-muted`}>{hidden ? "Hidden" : "Shown"}</td>
    </tr>
  );
}

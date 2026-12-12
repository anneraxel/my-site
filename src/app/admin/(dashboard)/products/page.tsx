import type { Metadata } from "next";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { getAdminCategoryFilterChoices, getAdminProducts } from "@/lib/data/admin";
import { getSiteSettings } from "@/lib/data/settings";
import { formatPrice } from "@/lib/format";
import { buttonClasses } from "@/components/ui/button";
import { StatusBadge } from "@/components/admin/status-badge";
import { ProductRowActions } from "@/components/admin/product-row-actions";
import { AdminIcon } from "@/components/admin/admin-icons";

export const metadata: Metadata = { title: "Products" };

const filtersSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  category: z.uuid().optional().catch(undefined),
  status: z.enum(["draft", "published", "archived"]).optional().catch(undefined),
});

/** /admin/products: every product, with search and filters. */
export default async function AdminProductsPage(props: PageProps<"/admin/products">) {
  await requireRole("editor");
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">Products</h1>
          <p className="mt-1 text-muted">Add, edit and publish the products on your website.</p>
        </div>
        <Link href="/admin/products/new" className={buttonClasses("primary", "md")}>
          + Add product
        </Link>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-line/60" aria-label="Loading products" />}>
        <ProductTable searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function ProductTable({ searchParams }: Pick<PageProps<"/admin/products">, "searchParams">) {
  const raw = await searchParams;
  const filters = filtersSchema.parse({
    q: typeof raw.q === "string" ? raw.q : "",
    category: typeof raw.category === "string" && raw.category ? raw.category : undefined,
    status: typeof raw.status === "string" && raw.status ? raw.status : undefined,
  });
  const [session, products, categories, settings] = await Promise.all([
    requireRole("editor"),
    getAdminProducts({ q: filters.q, categoryId: filters.category, status: filters.status }),
    getAdminCategoryFilterChoices(),
    getSiteSettings(),
  ]);
  const canDelete = roleAtLeast(session.role, "admin");
  const filtering = Boolean(filters.q || filters.category || filters.status);

  const selectClass = "h-10 rounded-[var(--radius-control)] border border-line bg-background px-3 text-sm";

  return (
    <div className="rounded-[var(--radius-card)] border border-line bg-background shadow-sm shadow-black/5">
      <Form action="/admin/products" className="flex flex-wrap items-end gap-3 border-b border-line p-4" role="search">
        <label className="min-w-48 flex-1 text-sm font-bold text-foreground">
          Search
          <input
            type="search"
            name="q"
            defaultValue={filters.q}
            placeholder="Name or product code"
            className="mt-1 h-10 w-full rounded-[var(--radius-control)] border border-line px-3 text-sm font-normal"
          />
        </label>
        <label className="text-sm font-bold text-foreground">
          Category
          <select name="category" defaultValue={filters.category ?? ""} className={`mt-1 block ${selectClass} font-normal`}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-bold text-foreground">
          Status
          <select name="status" defaultValue={filters.status ?? ""} className={`mt-1 block ${selectClass} font-normal`}>
            <option value="">Any status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </label>
        <button type="submit" className={buttonClasses("outline", "sm", "h-10")}>
          Apply
        </button>
        {filtering && (
          <Link href="/admin/products" className="h-10 px-2 text-sm leading-10 font-bold text-primary hover:underline">
            Clear
          </Link>
        )}
      </Form>

      <p className="px-4 pt-3 text-sm text-muted" aria-live="polite">
        {products.length} {products.length === 1 ? "product" : "products"}
        {filtering ? " found" : ""}
      </p>

      {products.length === 0 ? (
        <div className="p-10 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
            <AdminIcon name="box" />
          </span>
          <p className="mt-3 font-bold text-foreground">{filtering ? "No products match your search" : "No products yet"}</p>
          <p className="mt-1 text-sm text-muted">
            {filtering ? "Try other words or clear the filters." : "Click “Add product” to create your first one."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs font-bold tracking-wide text-muted uppercase">
                <th scope="col" className="px-4 py-3">
                  Product
                </th>
                <th scope="col" className="px-4 py-3">
                  Category
                </th>
                <th scope="col" className="px-4 py-3">
                  Price from
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-line align-middle last:border-0 hover:bg-surface/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative size-12 shrink-0 overflow-hidden rounded-[var(--radius-control)] border border-line bg-surface">
                        {p.cover && (
                          <Image src={p.cover.src} alt="" fill sizes="48px" unoptimized={p.cover.isSvg} className="object-contain" />
                        )}
                      </div>
                      <div>
                        <Link href={`/admin/products/${p.id}`} className="font-bold text-foreground hover:text-primary hover:underline">
                          {p.name}
                        </Link>
                        <p className="text-xs text-muted">
                          {p.code || "No code"}
                          {p.badge && <span className="ml-2 rounded-full bg-secondary px-1.5 py-0.5 font-bold text-on-secondary">{p.badge}</span>}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-foreground">{p.category || <span className="text-muted">None</span>}</td>
                  <td className="px-4 py-3 text-foreground">
                    {p.priceFrom != null ? formatPrice(p.priceFrom, settings.currency) : <span className="text-muted">Request a quote</span>}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-4 py-3">
                    <ProductRowActions id={p.id} name={p.name} canDelete={canDelete} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

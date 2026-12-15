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
import { ProductLiveSwitch } from "@/components/admin/product-live-switch";
import { ProductRowActions } from "@/components/admin/product-row-actions";
import { ProductSortInput } from "@/components/admin/product-sort-input";
import { AdminIcon } from "@/components/admin/admin-icons";
import { AdminPageHeader } from "@/components/admin/page-header";
import { adminTable } from "@/components/admin/admin-table";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Products" };

const filtersSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  category: z.uuid().optional().catch(undefined),
  status: z.enum(["draft", "published", "archived"]).optional().catch(undefined),
  order: z.literal("sort").optional().catch(undefined),
});

/** /admin/products: every product, with search and filters. */
export default async function AdminProductsPage(props: PageProps<"/admin/products">) {
  await requireRole("editor");
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Products"
        description="Add, edit and publish the products on your website."
        addHref="/admin/products/new"
        addLabel="Add product"
      />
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
    order: typeof raw.order === "string" && raw.order ? raw.order : undefined,
  });
  const [session, products, categories, settings] = await Promise.all([
    requireRole("editor"),
    getAdminProducts({ q: filters.q, categoryId: filters.category, status: filters.status, order: filters.order }),
    getAdminCategoryFilterChoices(),
    getSiteSettings(),
  ]);
  const canDelete = roleAtLeast(session.role, "admin");
  const filtering = Boolean(filters.q || filters.category || filters.status);
  // Clicking the Sort heading switches between "by Sort number" and "most recently changed first".
  const sortHeadingHref = (() => {
    const p = new URLSearchParams();
    if (filters.q) p.set("q", filters.q);
    if (filters.category) p.set("category", filters.category);
    if (filters.status) p.set("status", filters.status);
    if (filters.order !== "sort") p.set("order", "sort");
    const q = p.toString();
    return q ? `/admin/products?${q}` : "/admin/products";
  })();

  const selectClass = "h-10 rounded-[var(--radius-control)] border border-line bg-background px-3 text-sm";

  return (
    <div className="rounded-[var(--radius-card)] border border-line bg-background shadow-sm shadow-black/5">
      <Form action="/admin/products" className="flex flex-wrap items-end gap-3 border-b border-line p-4" role="search">
        {filters.order && <input type="hidden" name="order" value={filters.order} />}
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
          On website
          <select name="status" defaultValue={filters.status ?? ""} className={`mt-1 block ${selectClass} font-normal`}>
            <option value="">On and off</option>
            <option value="published">On</option>
            <option value="draft">Off</option>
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

      <p className="px-4 pt-4 text-sm text-muted" aria-live="polite">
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
        <div className="overflow-x-auto p-4 pt-3">
          <table className={`${adminTable.table} min-w-[60rem]`}>
            <thead>
              <tr className={adminTable.headRow}>
                <th scope="col" className={`${adminTable.th} w-px text-center`}>
                  #
                </th>
                <th scope="col" className={`${adminTable.th} w-px`}>
                  Picture
                </th>
                <th scope="col" className={adminTable.th}>
                  Product details
                </th>
                <th scope="col" className={adminTable.th}>
                  Settings
                </th>
                <th
                  scope="col"
                  className={`${adminTable.th} w-px text-center`}
                  aria-sort={filters.order === "sort" ? "ascending" : undefined}
                >
                  <Link
                    href={sortHeadingHref}
                    className="inline-flex items-center gap-1 hover:underline"
                    title={filters.order === "sort" ? "Show most recently changed first" : "Order the list by Sort number"}
                  >
                    Sort
                    <span aria-hidden="true" className={filters.order === "sort" ? "" : "opacity-50"}>
                      ▲
                    </span>
                  </Link>
                </th>
                <th scope="col" className={`${adminTable.th} w-px text-center`}>
                  On website
                </th>
                <th scope="col" className={`${adminTable.th} w-px text-center`}>
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((p, i) => (
                <tr key={p.id} className={`${adminTable.row} align-top`}>
                  <td className={`${adminTable.td} text-center text-muted`}>{i + 1}</td>
                  <td className={adminTable.td}>
                    <Link
                      href={`/admin/products/${p.id}?tab=pictures`}
                      className="relative block size-20 overflow-hidden border border-line bg-surface hover:border-primary"
                      title="Pictures"
                    >
                      {p.cover ? (
                        <Image src={p.cover.src} alt="" fill sizes="80px" unoptimized={p.cover.isSvg} className="object-contain" />
                      ) : (
                        <span className="flex size-full items-center justify-center text-muted">
                          <AdminIcon name="image" />
                        </span>
                      )}
                      <span className="sr-only">Pictures of {p.name}</span>
                    </Link>
                  </td>
                  <td className={adminTable.td}>
                    <Link href={`/admin/products/${p.id}`} className="font-bold text-primary hover:underline">
                      {p.name}
                    </Link>
                    {p.badge && (
                      <span className="ml-2 rounded-full bg-secondary px-1.5 py-0.5 text-xs font-bold text-on-secondary">{p.badge}</span>
                    )}
                    <dl className="mt-1 space-y-0.5 text-xs">
                      <DetailLine label="Category" value={p.category} empty="None" />
                      <DetailLine label="Code" value={p.code} empty="None" />
                      {p.specs.map((s) => (
                        <DetailLine key={s.label} label={s.label} value={s.value} />
                      ))}
                    </dl>
                  </td>
                  <td className={adminTable.td}>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
                      <SettingLine label="Price from" value={p.priceFrom != null ? formatPrice(p.priceFrom, settings.currency) : "Request a quote"} />
                      <SettingLine label="Minimum order" value={p.minOrderQty != null ? String(p.minOrderQty) : "None"} />
                      <SettingLine label="Instant price quote" value={p.priceOptionCount > 0 ? "Yes" : "No"} />
                      <SettingLine label="Collections" value={p.collections.join(", ") || "None"} />
                      <SettingLine label="Featured" value={p.isFeatured ? "Yes" : "No"} />
                    </dl>
                  </td>
                  <td className={`${adminTable.td} align-middle`}>
                    <ProductSortInput id={p.id} name={p.name} sortOrder={p.sortOrder} />
                  </td>
                  <td className={`${adminTable.td} align-middle`}>
                    <ProductLiveSwitch id={p.id} name={p.name} status={p.status} />
                  </td>
                  <td className={`${adminTable.td} align-middle`}>
                    <ProductRowActions id={p.id} name={p.name} slug={p.slug} status={p.status} canDelete={canDelete} />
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

/** One "Label: value" line under the product name. */
function DetailLine({ label, value, empty }: { label: string; value: string; empty?: string }) {
  if (!value && !empty) return null;
  return (
    <div className="flex gap-1">
      <dt className="text-muted">{label}:</dt>
      <dd className={value ? "text-foreground" : "text-muted"}>{value || empty}</dd>
    </div>
  );
}

/** One "Label : value" line in the Settings column. */
function SettingLine({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-right font-bold text-foreground">{label} :</dt>
      <dd className="text-foreground">{value}</dd>
    </>
  );
}

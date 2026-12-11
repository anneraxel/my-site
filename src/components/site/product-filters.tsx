"use client";

import Form from "next/form";
import Link from "next/link";
import type { CategoryFilterOption } from "@/lib/data/catalog";
import { SORT_OPTIONS, type SortValue } from "@/lib/product-sort";

const chip = (active: boolean) =>
  `inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-bold transition-colors ${
    active
      ? "border-primary bg-primary text-on-primary"
      : "border-line bg-background text-foreground hover:border-primary hover:text-primary"
  }`;

/**
 * Category buttons and a "Sort by" menu for /products. Everything is a normal
 * link or form, so it also works without JavaScript and can be bookmarked.
 */
export function ProductFilters({
  options,
  category,
  sort,
}: {
  options: CategoryFilterOption[];
  category: string | null;
  sort: SortValue;
}) {
  const parent = options.find((o) => o.slug === category || o.children.some((c) => c.slug === category)) ?? null;
  const href = (slug: string | null) => {
    const params = new URLSearchParams();
    if (slug) params.set("category", slug);
    if (sort !== "featured") params.set("sort", sort);
    const qs = params.toString();
    return qs ? `/products?${qs}` : "/products";
  };

  return (
    <section aria-label="Filter products" className="space-y-4 rounded-[var(--radius-card)] border border-line bg-background p-4 shadow-sm shadow-black/5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold tracking-wide text-muted uppercase">Category</h2>
        <Form action="/products" className="flex items-center gap-2">
          {category && <input type="hidden" name="category" value={category} />}
          <label htmlFor="products-sort" className="text-sm font-bold text-foreground">
            Sort by
          </label>
          <select
            id="products-sort"
            name="sort"
            defaultValue={sort}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
            className="h-10 cursor-pointer rounded-[var(--radius-control)] border border-line bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          >
            {SORT_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <noscript>
            <button type="submit" className="h-10 rounded-[var(--radius-control)] bg-primary px-3 text-sm font-bold text-on-primary">
              Apply
            </button>
          </noscript>
        </Form>
      </div>

      <ul className="flex flex-wrap gap-2">
        <li>
          <Link href={href(null)} className={chip(category === null)} aria-current={category === null ? "true" : undefined}>
            All products
          </Link>
        </li>
        {options.map((o) => (
          <li key={o.slug}>
            <Link href={href(o.slug)} className={chip(category === o.slug)} aria-current={category === o.slug ? "true" : undefined}>
              {o.name}
              <span className="font-normal opacity-75">({o.count})</span>
            </Link>
          </li>
        ))}
      </ul>

      {parent && parent.children.length > 0 && (
        <div className="border-t border-line pt-4">
          <h3 className="sr-only">Types of {parent.name}</h3>
          <ul className="flex flex-wrap gap-2">
            {parent.children.map((c) => (
              <li key={c.slug}>
                <Link href={href(c.slug)} className={chip(category === c.slug)} aria-current={category === c.slug ? "true" : undefined}>
                  {c.name}
                  <span className="font-normal opacity-75">({c.count})</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

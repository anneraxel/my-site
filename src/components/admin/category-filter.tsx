"use client";

import { useState } from "react";
import type { CategoryFilterChoice } from "@/lib/data/admin";

/**
 * Two dropdowns for the products list filter: a main category, then one of
 * its subcategories. The form sends one "category" value: the subcategory
 * if one is picked, otherwise the main category (which includes the
 * products of all its subcategories).
 */
export function CategoryFilter({
  categories,
  value,
  selectClass,
}: {
  categories: CategoryFilterChoice[];
  /** The category the list is filtered by now (main or sub), "" for all. */
  value: string;
  selectClass: string;
}) {
  const parentOf = categories.find((c) => c.children.some((x) => x.id === value));
  const [mainId, setMainId] = useState(parentOf?.id ?? (categories.some((c) => c.id === value) ? value : ""));
  const [subId, setSubId] = useState(parentOf ? value : "");
  const subs = categories.find((c) => c.id === mainId)?.children ?? [];

  return (
    <>
      <input type="hidden" name="category" value={subId || mainId} />
      <label className="text-sm font-bold text-foreground">
        Main category
        <select
          value={mainId}
          onChange={(e) => {
            setMainId(e.target.value);
            setSubId("");
          }}
          className={`mt-1 block ${selectClass} font-normal`}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-bold text-foreground">
        Subcategory
        <select
          value={subId}
          onChange={(e) => setSubId(e.target.value)}
          disabled={subs.length === 0}
          className={`mt-1 block ${selectClass} font-normal disabled:opacity-50`}
        >
          <option value="">{mainId ? "All subcategories" : "Choose a main category first"}</option>
          {subs.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

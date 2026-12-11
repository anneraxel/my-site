"use client";

import Form from "next/form";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { SearchSuggestions } from "@/lib/data/products";
import { MIN_SUGGEST_LENGTH } from "@/lib/search";
import { SearchIcon } from "@/components/ui/icons";

interface Option {
  key: string;
  href: string;
  content: ReactNode;
}

/**
 * Product search box. From 3 letters it suggests matching words, categories
 * and products. Arrow keys move through the list, Enter opens the highlighted
 * suggestion (or searches what was typed), Escape closes the list.
 * Without JavaScript it still submits to /search?q=...
 */
export function SearchForm({ id, className = "" }: { id: string; className?: string }) {
  const router = useRouter();
  const listId = useId();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [result, setResult] = useState<{ query: string; data: SearchSuggestions } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const query = value.trim().toLowerCase().replace(/\s+/g, " ");
  const longEnough = query.length >= MIN_SUGGEST_LENGTH;

  useEffect(() => {
    if (!longEnough) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search-suggestions?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        if (res.ok) setResult({ query, data: (await res.json()) as SearchSuggestions });
      } catch {
        // Aborted or offline: keep the box working without suggestions.
      }
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, longEnough]);

  const data = longEnough && result?.query === query ? result.data : null;
  const searchHref = `/search?q=${encodeURIComponent(value.trim())}`;

  const termOptions: Option[] = (data?.terms ?? []).map((term) => ({
    key: `t-${term}`,
    href: `/search?q=${encodeURIComponent(term)}`,
    content: (
      <span className="flex items-center gap-3">
        <SearchIcon size={14} className="shrink-0 text-muted" aria-hidden="true" />
        <span>
          <strong>{term.slice(0, query.length)}</strong>
          {term.slice(query.length)}
        </span>
      </span>
    ),
  }));
  const categoryOptions: Option[] = (data?.categories ?? []).map((c) => ({
    key: `c-${c.href}`,
    href: c.href,
    content: <span>{c.name}</span>,
  }));
  const productOptions: Option[] = (data?.products ?? []).map((p) => ({
    key: `p-${p.href}`,
    href: p.href,
    content: (
      <span className="flex items-center gap-3">
        <span className="relative size-9 shrink-0 overflow-hidden rounded-md bg-surface">
          {p.image && <Image src={p.image.src} alt="" fill sizes="36px" unoptimized={p.image.isSvg} className="object-contain" />}
        </span>
        <span>{p.name}</span>
      </span>
    ),
  }));
  const searchOption: Option = {
    key: "search",
    href: searchHref,
    content: (
      <span>
        Search for “<strong>{value.trim()}</strong>”
      </span>
    ),
  };

  const groups = [
    { label: "Suggestions", options: termOptions },
    { label: "Categories", options: categoryOptions },
    { label: "Products", options: productOptions },
    { label: "", options: [searchOption] },
  ].filter((g) => g.options.length > 0);
  const all = groups.flatMap((g) => g.options);
  const showList = open && data !== null;
  const optionId = (i: number) => `${listId}-opt-${i}`;

  function go(href: string) {
    setOpen(false);
    setActive(-1);
    router.push(href);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
      return;
    }
    if (!showList) {
      if (e.key === "ArrowDown" && longEnough) setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % all.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? all.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0 && all[active]) {
      e.preventDefault();
      go(all[active].href);
    }
  }

  let index = -1;

  return (
    <div className={`relative w-full ${className}`}>
      <Form
        ref={formRef}
        action="/search"
        role="search"
        onSubmit={() => setOpen(false)}
        className="flex h-12 w-full overflow-hidden rounded-[var(--radius-control)] border border-line bg-surface focus-within:border-primary focus-within:bg-background"
      >
        <label htmlFor={id} className="sr-only">
          Search products
        </label>
        <span className="flex items-center pl-4 text-muted" aria-hidden="true">
          <SearchIcon size={18} />
        </span>
        <input
          id={id}
          name="q"
          type="search"
          placeholder="Search products…"
          autoComplete="off"
          maxLength={100}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
          className="min-w-0 flex-1 bg-transparent px-3 text-sm text-foreground placeholder:text-muted focus:outline-none"
        />
        <button
          type="submit"
          className="shrink-0 bg-primary px-5 text-sm font-bold text-on-primary hover:bg-primary-strong sm:px-7"
        >
          Search
        </button>
      </Form>

      <div
        id={listId}
        role="listbox"
        aria-label="Search suggestions"
        hidden={!showList}
        className="absolute inset-x-0 top-full z-50 mt-1 max-h-[70vh] overflow-y-auto rounded-[var(--radius-control)] border border-line bg-background py-2 text-sm shadow-xl shadow-black/10"
      >
        {groups.map((group) => (
          <div key={group.label || "search"} role="group" aria-label={group.label || "Search"} className="py-1">
            {group.label && (
              <p aria-hidden="true" className="px-4 pt-1 pb-1.5 text-xs font-bold tracking-wide text-muted uppercase">
                {group.label}
              </p>
            )}
            {group.options.map((option) => {
              index += 1;
              const i = index;
              return (
                <div
                  key={option.key}
                  id={optionId(i)}
                  role="option"
                  aria-selected={i === active}
                  // Keep focus in the input so the list doesn't close before the click lands.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => go(option.href)}
                  onMouseEnter={() => setActive(i)}
                  className={`cursor-pointer px-4 py-2 text-foreground ${i === active ? "bg-primary-soft" : ""} ${
                    group.label === "" ? "border-t border-line text-primary" : ""
                  }`}
                >
                  {option.content}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

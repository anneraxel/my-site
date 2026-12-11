import Form from "next/form";
import { SearchIcon } from "@/components/ui/icons";

/** Product search box. Submits to /search?q=... (works without JavaScript too). */
export function SearchForm({ id, className = "" }: { id: string; className?: string }) {
  return (
    <Form
      action="/search"
      role="search"
      className={`flex h-12 w-full overflow-hidden rounded-[var(--radius-control)] border border-line bg-surface focus-within:border-primary focus-within:bg-background ${className}`}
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
        className="min-w-0 flex-1 bg-transparent px-3 text-sm text-foreground placeholder:text-muted focus:outline-none"
      />
      <button
        type="submit"
        className="shrink-0 bg-primary px-5 text-sm font-bold text-on-primary hover:bg-primary-strong sm:px-7"
      >
        Search
      </button>
    </Form>
  );
}

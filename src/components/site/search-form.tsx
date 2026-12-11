import Form from "next/form";
import { SearchIcon } from "@/components/ui/icons";

/** Product search box. Submits to /search?q=... (works without JavaScript too). */
export function SearchForm({ id, className = "" }: { id: string; className?: string }) {
  return (
    <Form action="/search" role="search" className={`relative w-full ${className}`}>
      <label htmlFor={id} className="sr-only">
        Search products
      </label>
      <input
        id={id}
        name="q"
        type="search"
        placeholder="Search products…"
        autoComplete="off"
        maxLength={100}
        className="h-11 w-full rounded-full border-2 border-line bg-surface pr-14 pl-5 text-sm text-foreground placeholder:text-muted focus:border-primary focus:bg-background focus:outline-none"
      />
      <button
        type="submit"
        aria-label="Search"
        className="absolute top-1 right-1 flex size-9 items-center justify-center rounded-full bg-primary text-on-primary hover:bg-primary-strong"
      >
        <SearchIcon size={18} />
      </button>
    </Form>
  );
}

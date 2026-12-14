/**
 * Shared look for admin tables: light-blue gradient header row (colours in globals.css) with white text, bordered
 * cells and lightly striped rows. Use these class names on <thead>, <th>,
 * <tbody> rows and <td> so every admin table matches.
 */
export const adminTable = {
  table: "w-full border-collapse text-sm",
  headRow: "admin-table-head text-left",
  th: "border border-[var(--admin-head-line)] px-3 py-2.5 text-sm font-semibold whitespace-nowrap",
  row: "align-middle even:bg-surface hover:bg-primary-soft",
  td: "border border-line px-3 py-2.5",
} as const;

/** Small square bordered icon button used in table "Action" cells. */
export const adminIconButton =
  "inline-flex size-8 items-center justify-center rounded-[4px] border border-line bg-background text-muted transition-colors hover:border-primary hover:text-primary disabled:opacity-50";

/** Large thin light-blue page title. */
export const adminTitle = "font-heading text-2xl font-light text-primary sm:text-3xl";

/** White box that holds a table (with room around it, like the reference design). */
export const adminPanel = "rounded-[var(--radius-card)] border border-line bg-background shadow-sm shadow-black/5";

/** Scroll area inside a panel, so wide tables scroll sideways on phones. */
export const adminTableWrap = "overflow-x-auto p-4";

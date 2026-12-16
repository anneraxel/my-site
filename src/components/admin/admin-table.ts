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

/**
 * The same look as adminTable (blue header, a line between every column,
 * striped rows) for lists built from rows of boxes instead of a <table>,
 * because their rows can be dragged (categories, collections, page sections).
 * Put `th`/`td` plus a width from `col` on every cell; the first cell has no left line.
 */
export const adminCols = {
  /** Scrolls sideways on phones. */
  wrap: "overflow-x-auto",
  box: "min-w-[36rem] border border-line",
  head: "admin-table-head flex items-stretch text-sm font-semibold",
  th: "flex items-center border-l border-[var(--admin-head-line)] px-3 py-2.5 first:border-l-0",
  list: "divide-y divide-line [&>li:nth-child(even)]:bg-surface",
  row: "flex items-stretch text-sm hover:bg-primary-soft",
  td: "flex items-center border-l border-line px-3 py-2.5 first:border-l-0",
  col: {
    handle: "w-12 shrink-0 justify-center px-0",
    num: "w-12 shrink-0 justify-center",
    pic: "w-20 shrink-0 justify-center",
    main: "min-w-0 flex-1",
    status: "w-28 shrink-0 justify-center",
    action: "w-24 shrink-0 justify-center",
  },
} as const;

/** Solid coloured Save buttons in editor headers (add a bg colour). */
export const adminSaveButton =
  "inline-flex h-9 items-center gap-1.5 rounded-[4px] px-3 text-sm font-bold text-white shadow-sm transition-colors disabled:opacity-60";
/** Plain Reset / Back buttons in editor headers. */
export const adminPlainButton =
  "inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-line bg-background px-3 text-sm font-bold text-muted hover:border-primary hover:text-primary disabled:opacity-50";

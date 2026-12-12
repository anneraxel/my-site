"use client";

import { useEffect, useState } from "react";
import type { MenuChoices } from "@/lib/data/admin";
import { saveMenu } from "@/lib/actions/menus";
import { MENU_INFO } from "@/lib/admin/menu-info";
import { menuFormSchema, type MenuFormItem, type MenuLinkType } from "@/lib/validation/menu";
import { NAV_ICON_NAMES } from "@/components/ui/icons";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AdminPageHeader } from "./page-header";
import { CheckboxField, ImageField, PrimaryButton, SaveBar, SelectField, TextArea, TextField, errorsFrom, useAdminAction, type Errors } from "./form-fields";

/** A menu item while editing: `_key` keeps track of it when items move (the server ignores it). */
type EditItem = Omit<MenuFormItem, "children"> & { _key: string; children: EditItem[] };
type Path = number[];

const LINK_TYPES: { value: MenuLinkType; label: string }[] = [
  { value: "page", label: "A page" },
  { value: "category", label: "A category" },
  { value: "tag", label: "A collection" },
  { value: "product", label: "A product" },
  { value: "url", label: "A web address" },
  { value: "none", label: "No link (heading only)" },
];

let keyCount = 0;
const newKey = () => `k${++keyCount}`;

function withKeys(items: MenuFormItem[]): EditItem[] {
  return items.map((i) => ({ ...i, _key: newKey(), children: withKeys(i.children) }));
}

function blankItem(): EditItem {
  return {
    _key: newKey(),
    id: null,
    label: "",
    description: "",
    link_type: "page",
    url: "",
    page_id: null,
    category_id: null,
    tag_id: null,
    product_id: null,
    image_id: null,
    icon: "",
    open_in_new_tab: false,
    is_visible: true,
    children: [],
  };
}

/** Changes the list that holds the item at `path` (the top list for a top-level item). */
function editList(items: EditItem[], path: Path, fn: (list: EditItem[], index: number) => EditItem[]): EditItem[] {
  if (path.length === 1) return fn(items, path[0]);
  const [first, ...rest] = path;
  return items.map((it, i) => (i === first ? { ...it, children: editList(it.children, rest, fn) } : it));
}

const errorKey = (path: Path) => `items.${path.join(".children.")}`;

function countAll(items: EditItem[]): number {
  return items.reduce((n, i) => n + 1 + countAll(i.children), 0);
}

/** Edit one menu: items in up to three levels, each with a link, icon, picture and visibility. */
export function MenuEditor({
  menuId,
  menuKey,
  name,
  initial,
  choices,
}: {
  menuId: string;
  menuKey: string;
  name: string;
  initial: MenuFormItem[];
  choices: MenuChoices;
}) {
  const info = MENU_INFO[menuKey] ?? { label: name, where: "", levels: ["Item.", "Sub-item.", "Sub-sub-item."], maxDepth: 3 };
  const [items, setItems] = useState<EditItem[]>(() => withKeys(initial));
  const [errors, setErrors] = useState<Errors>({});
  const [dirty, setDirty] = useState(false);
  const [open, setOpen] = useState<string[]>([]);
  const [removing, setRemoving] = useState<{ path: Path; item: EditItem } | null>(null);
  const { result, setResult, busy, pending, run } = useAdminAction();

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const change = (next: EditItem[], structural = false) => {
    setItems(next);
    setDirty(true);
    if (structural) setErrors({}); // error positions refer to the old order
  };
  const toggle = (key: string) => setOpen((o) => (o.includes(key) ? o.filter((k) => k !== key) : [...o, key]));

  const update = (path: Path, patch: Partial<EditItem>) => change(editList(items, path, (list, i) => list.map((it, j) => (j === i ? { ...it, ...patch } : it))));
  const move = (path: Path, by: -1 | 1) =>
    change(
      editList(items, path, (list, i) => {
        const next = [...list];
        [next[i], next[i + by]] = [next[i + by], next[i]];
        return next;
      }),
      true,
    );
  const addChild = (path: Path | null) => {
    const item = blankItem();
    if (path === null) change([...items, item], true);
    else change(editList(items, path, (list, i) => list.map((it, j) => (j === i ? { ...it, children: [...it.children, item] } : it))), true);
    setOpen((o) => [...o, item._key]);
  };
  const remove = () => {
    if (!removing) return;
    change(editList(items, removing.path, (list, i) => list.filter((_, j) => j !== i)), true);
    setRemoving(null);
  };

  const save = () => {
    const values = { menu_id: menuId, items };
    const parsed = menuFormSchema.safeParse(values);
    const errs = parsed.success ? {} : errorsFrom(parsed.error.issues);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      // Open every item with a problem.
      const keys: string[] = [];
      const walk = (list: EditItem[], path: Path) =>
        list.forEach((it, i) => {
          const p = [...path, i];
          if (Object.keys(errs).some((k) => k.startsWith(`${errorKey(p)}.`) && !k.slice(errorKey(p).length + 1).startsWith("children."))) keys.push(it._key);
          walk(it.children, p);
        });
      walk(items, []);
      setOpen((o) => [...new Set([...o, ...keys])]);
      setResult({ ok: false, message: "Please fix the highlighted fields." });
      return;
    }
    run("save", () => saveMenu(values), (r) => {
      if (!r.ok && r.fieldErrors) setErrors(r.fieldErrors);
      if (r.ok) setDirty(false);
    });
  };

  const ctx = { choices, errors, open, toggle, update, move, addChild, setRemoving, maxDepth: info.maxDepth, levels: info.levels };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <AdminPageHeader title={info.label} description={info.where} back={{ href: "/admin/navigation", label: "All menus" }} />

      <section className="rounded-[var(--radius-card)] border border-line bg-background p-4 text-sm shadow-sm shadow-black/5">
        <h2 className="font-bold text-foreground">How the levels work</h2>
        <ol className="mt-2 space-y-1 text-muted">
          {info.levels.map((l, i) => (
            <li key={i}>
              <span className="font-bold text-foreground">Level {i + 1}:</span> {l}
            </li>
          ))}
        </ol>
      </section>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="space-y-4"
      >
        {errors.items && <p className="text-sm font-bold text-red-700">{errors.items}</p>}
        {items.length === 0 && (
          <p className="rounded-[var(--radius-card)] border border-dashed border-line bg-background px-4 py-8 text-center text-sm text-muted">This menu is empty.</p>
        )}
        <ItemList items={items} path={[]} depth={1} ctx={ctx} />
        <button
          type="button"
          onClick={() => addChild(null)}
          className="w-full rounded-[var(--radius-card)] border-2 border-dashed border-primary/50 px-4 py-3 text-sm font-bold text-primary hover:bg-primary-soft"
        >
          + Add level-1 item
        </button>
        <p className="text-xs text-muted">{countAll(items)} items in this menu.</p>

        <SaveBar result={result} errorCount={Object.keys(errors).length} dirty={dirty}>
          <PrimaryButton type="submit" busy={busy === "save"} busyLabel="Saving…" disabled={pending}>
            Save menu
          </PrimaryButton>
        </SaveBar>
      </form>

      <ConfirmDialog
        open={removing !== null}
        title={`Remove "${removing?.item.label || "this item"}"?`}
        confirmLabel="Yes, remove"
        danger
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      >
        {removing && removing.item.children.length > 0
          ? `Its ${countAll(removing.item.children)} sub-items are removed too. To keep it for later, press Cancel and untick "Show on the website" instead.`
          : 'To keep it for later, press Cancel and untick "Show on the website" instead.'}{" "}
        Nothing changes on the website until you save.
      </ConfirmDialog>
    </div>
  );
}

interface Ctx {
  choices: MenuChoices;
  errors: Errors;
  open: string[];
  toggle: (key: string) => void;
  update: (path: Path, patch: Partial<EditItem>) => void;
  move: (path: Path, by: -1 | 1) => void;
  addChild: (path: Path) => void;
  setRemoving: (r: { path: Path; item: EditItem }) => void;
  maxDepth: number;
  levels: string[];
}

function ItemList({ items, path, depth, ctx }: { items: EditItem[]; path: Path; depth: number; ctx: Ctx }) {
  if (items.length === 0) return null;
  return (
    <ol className={depth === 1 ? "space-y-3" : "mt-3 space-y-2 border-l-2 border-primary-soft pl-3 sm:pl-5"}>
      {items.map((item, i) => (
        <ItemEditor key={item._key} item={item} path={[...path, i]} depth={depth} isFirst={i === 0} isLast={i === items.length - 1} ctx={ctx} />
      ))}
    </ol>
  );
}

function linkSummary(item: EditItem, choices: MenuChoices): string {
  const find = (list: { id: string; name?: string; title?: string }[], id: string | null) => {
    const f = list.find((x) => x.id === id);
    return f ? (f.name ?? f.title ?? "") : "not chosen";
  };
  switch (item.link_type) {
    case "page":
      return `Page: ${find(choices.pages, item.page_id)}`;
    case "category":
      return `Category: ${find(choices.categories, item.category_id)}`;
    case "tag":
      return `Collection: ${find(choices.collections, item.tag_id)}`;
    case "product":
      return `Product: ${find(choices.products, item.product_id)}`;
    case "url":
      return item.url || "No address yet";
    case "none":
      return "Heading only";
  }
}

function ItemEditor({ item, path, depth, isFirst, isLast, ctx }: { item: EditItem; path: Path; depth: number; isFirst: boolean; isLast: boolean; ctx: Ctx }) {
  const isOpen = ctx.open.includes(item._key);
  const key = errorKey(path);
  const err = (field: string) => ctx.errors[`${key}.${field}`];
  const ownErrors = Object.keys(ctx.errors).some((k) => k.startsWith(`${key}.`) && !k.slice(key.length + 1).startsWith("children."));
  const set = (patch: Partial<EditItem>) => ctx.update(path, patch);
  const btn = "rounded-full px-2.5 py-1 text-sm font-bold hover:bg-primary-soft disabled:opacity-30";
  const name = item.label || "New item";
  const c = ctx.choices;

  return (
    <li>
      <div className={`rounded-[var(--radius-card)] border bg-background shadow-sm shadow-black/5 ${ownErrors ? "border-red-300" : "border-line"} ${item.is_visible ? "" : "opacity-75"}`}>
        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
          <button type="button" onClick={() => ctx.toggle(item._key)} aria-expanded={isOpen} className="min-w-40 flex-1 text-left">
            <span className="block font-bold text-foreground">
              {name}
              {!item.is_visible && <span className="ml-2 rounded-full bg-surface px-2 py-0.5 text-xs font-bold text-muted">Hidden</span>}
              {ownErrors && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">Needs attention</span>}
            </span>
            <span className="block truncate text-xs text-muted">
              Level {depth} · {linkSummary(item, c)}
            </span>
          </button>
          <div className="flex flex-wrap items-center gap-0.5">
            <button type="button" className={`${btn} text-primary`} disabled={isFirst} onClick={() => ctx.move(path, -1)} aria-label={`Move ${name} up`} title="Move up">
              ↑
            </button>
            <button type="button" className={`${btn} text-primary`} disabled={isLast} onClick={() => ctx.move(path, 1)} aria-label={`Move ${name} down`} title="Move down">
              ↓
            </button>
            <button type="button" className={`${btn} text-primary`} onClick={() => ctx.toggle(item._key)}>
              {isOpen ? "Close" : "Edit"}
              <span className="sr-only"> {name}</span>
            </button>
            {depth < ctx.maxDepth && (
              <button type="button" className={`${btn} text-primary`} onClick={() => ctx.addChild(path)}>
                + Sub-item<span className="sr-only"> under {name}</span>
              </button>
            )}
            <button type="button" className={`${btn} text-red-700 hover:bg-red-50`} onClick={() => ctx.setRemoving({ path, item })}>
              Remove<span className="sr-only"> {name}</span>
            </button>
          </div>
        </div>

        {isOpen && (
          <div className="space-y-4 border-t border-line px-4 py-4">
            <p className="text-xs text-muted">{ctx.levels[depth - 1]}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Menu text" required value={item.label} onChange={(label) => set({ label })} maxLength={80} error={err("label")} />
              <SelectField label="Links to" value={item.link_type} onChange={(v) => set({ link_type: v as MenuLinkType })} options={LINK_TYPES} />
              {item.link_type === "page" && (
                <SelectField
                  label="Page"
                  value={item.page_id ?? ""}
                  onChange={(v) => set({ page_id: v || null })}
                  options={[{ value: "", label: "Choose a page…" }, ...c.pages.map((p) => ({ value: p.id, label: p.title }))]}
                  error={err("page_id")}
                />
              )}
              {item.link_type === "category" && (
                <SelectField
                  label="Category"
                  value={item.category_id ?? ""}
                  onChange={(v) => set({ category_id: v || null })}
                  options={[{ value: "", label: "Choose a category…" }, ...c.categories.map((x) => ({ value: x.id, label: x.parentName ? `${x.parentName} › ${x.name}` : x.name }))]}
                  error={err("category_id")}
                />
              )}
              {item.link_type === "tag" && (
                <SelectField
                  label="Collection"
                  value={item.tag_id ?? ""}
                  onChange={(v) => set({ tag_id: v || null })}
                  options={[{ value: "", label: "Choose a collection…" }, ...c.collections.map((x) => ({ value: x.id, label: x.name }))]}
                  error={err("tag_id")}
                />
              )}
              {item.link_type === "product" && (
                <SelectField
                  label="Product"
                  value={item.product_id ?? ""}
                  onChange={(v) => set({ product_id: v || null })}
                  options={[{ value: "", label: "Choose a product…" }, ...c.products.map((x) => ({ value: x.id, label: x.name }))]}
                  error={err("product_id")}
                />
              )}
              {item.link_type === "url" && (
                <TextField
                  label="Web address"
                  value={item.url}
                  onChange={(url) => set({ url })}
                  maxLength={500}
                  placeholder="/contact or https://…"
                  error={err("url")}
                />
              )}
              <SelectField
                label="Icon"
                value={item.icon}
                onChange={(icon) => set({ icon })}
                options={[{ value: "", label: "No icon" }, ...NAV_ICON_NAMES.map((n) => ({ value: n, label: n }))]}
              />
            </div>
            <TextArea
              label="Description (optional)"
              rows={2}
              value={item.description}
              onChange={(description) => set({ description })}
              maxLength={200}
              error={err("description")}
              hint="A short line shown under the menu text in drop-downs."
            />
            <ImageField label="Picture (optional)" value={item.image_id} onChange={(image_id) => set({ image_id })} images={c.images} />
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <CheckboxField label="Show on the website" checked={item.is_visible} onChange={(is_visible) => set({ is_visible })} />
              {item.link_type === "url" && <CheckboxField label="Open in a new tab" checked={item.open_in_new_tab} onChange={(open_in_new_tab) => set({ open_in_new_tab })} />}
            </div>
          </div>
        )}
      </div>
      <ItemList items={item.children} path={path} depth={depth + 1} ctx={ctx} />
    </li>
  );
}

"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition, type KeyboardEvent, type ReactNode } from "react";
import type { ImageData } from "@/lib/data/media";
import type { ContentStatus } from "@/lib/types";
import type { TaxSettings } from "@/lib/pricing";
import { productFormSchema, slugify, type ProductFormValues } from "@/lib/validation/product";
import {
  deleteProduct,
  duplicateProduct,
  saveProduct,
  type ProductActionResult,
} from "@/lib/actions/products";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "./status-badge";
import { OnOffSwitch } from "./on-off-switch";
import { AdminIcon, type AdminIconName } from "./admin-icons";
import { adminIconButton } from "./admin-table";
import { ActionMessage, toneFor } from "./action-message";
import { RichTextEditor } from "./rich-text-editor";
import { SpecRows } from "./spec-rows";
import { ImagePickerDialog, useWithUploaded } from "./image-picker";
import { PriceMatrixEditor, fromMatrix, toMatrix, type PriceMatrix } from "./price-matrix";

export interface ProductEditorProps {
  product: {
    id: string | null;
    status: ContentStatus;
    updatedAt: string | null;
    /** Saved changes that are not on the website yet. */
    hasDraft?: boolean;
    values: ProductFormValues;
  };
  choices: {
    categories: { id: string; name: string; parentName: string | null }[];
    collections: { id: string; name: string }[];
    images: ImageData[];
    takenSlugs: { id: string; slug: string }[];
  };
  tax: TaxSettings;
  currencySymbol: string;
  canDelete: boolean;
}

/** Text boxes keep what was typed; numbers are converted when saving. */
type FormState = Omit<ProductFormValues, "price_from" | "min_order_qty" | "price_options"> & {
  price_from: string;
  min_order_qty: string;
};

function toFormState(v: ProductFormValues): FormState {
  return {
    ...v,
    price_from: v.price_from == null ? "" : String(v.price_from),
    min_order_qty: v.min_order_qty == null ? "" : String(v.min_order_qty),
  };
}

/** Admin product form: add a new product or edit an existing one. */
export function ProductEditor({ product, choices, tax, currencySymbol, canDelete }: ProductEditorProps) {
  const router = useRouter();
  // The product's id once it exists (a new product gets one on its first save).
  const [savedId, setSavedId] = useState<string | null>(product.id);
  const isNew = savedId === null;
  // On website: new products start On; existing ones keep their current state.
  const [live, setLive] = useState(product.id === null || product.status === "published");
  const [confirmLeave, setConfirmLeave] = useState<"reset" | "back" | null>(null);
  const [form, setForm] = useState<FormState>(() => toFormState(product.values));
  const [matrix, setMatrix] = useState<PriceMatrix>(() => toMatrix(product.values.price_options));
  /** How the form looked at the last save (or when the page opened): what Reset goes back to. */
  const [lastSaved, setLastSaved] = useState(() => ({ form: toFormState(product.values), matrix: toMatrix(product.values.price_options), live: product.id === null || product.status === "published" }));
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ProductActionResult | null>(null);
  const [busy, setBusy] = useState<"save" | "back" | "continue" | "duplicate" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();
  const [dirty, setDirty] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  /** Which picture is being swapped for another one (keeps its place in the order). */
  const [replaceIndex, setReplaceIndex] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [tab, setTab] = useState<ProductTab>("details");

  /** Shows the errors, and opens the first tab that has one if the current tab has none. */
  const showErrors = (errs: Record<string, string>) => {
    setErrors(errs);
    const counts = countErrors(errs);
    if (counts[tab] === 0) {
      const first = PRODUCT_TABS.find((t) => counts[t.id] > 0);
      if (first) setTab(first.id);
    }
  };

  // Warn before leaving the page with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
    if (errors[key as string]) setErrors((e) => withoutKey(e, key as string));
  };

  const setName = (name: string) => {
    setForm((f) => ({ ...f, name, slug: slugTouched ? f.slug : slugify(name) }));
    setDirty(true);
  };

  const allImages = useWithUploaded(choices.images);
  const imagesById = useMemo(() => new Map(allImages.map((i) => [i.id, i])), [allImages]);
  const slugTakenBy = choices.takenSlugs.find((t) => t.slug === form.slug && t.id !== savedId);

  /** What gets sent to the server, in the exact shape the form rules expect. */
  const values = (): unknown => ({
    ...form,
    price_from: form.price_from,
    min_order_qty: form.min_order_qty,
    price_options: fromMatrix(matrix),
  });

  /**
   * Save, then: "save" stays here, "back" returns to the products list,
   * "continue" opens the next tab.
   */
  const submit = (then: "save" | "back" | "continue") => {
    setResult(null);
    const local = productFormSchema.safeParse(values());
    if (!local.success) {
      const errs: Record<string, string> = {};
      for (const issue of local.error.issues) errs[issue.path.join(".")] ??= issue.message;
      showErrors(errs);
      setResult({ ok: false, message: "Please fix the highlighted fields." });
      return;
    }
    if (slugTakenBy) {
      showErrors({ slug: "Another product already uses this web address" });
      setResult({ ok: false, message: "Please fix the highlighted fields." });
      return;
    }
    setErrors({});
    setBusy(then);
    startTransition(async () => {
      const r = await saveProduct({ id: savedId, values: values(), live });
      setResult(r);
      if (!r.ok && r.fieldErrors) showErrors(r.fieldErrors);
      // A new product exists from now on (even if a later step failed): later saves update it.
      if (r.id && savedId === null) {
        setSavedId(r.id);
        window.history.replaceState(null, "", `/admin/products/${r.id}`);
      }
      if (r.ok) {
        setDirty(false);
        setLastSaved({ form, matrix, live });
        if (then === "back") router.push("/admin/products");
        else {
          if (then === "continue") {
            const i = PRODUCT_TABS.findIndex((t) => t.id === tab);
            if (i < PRODUCT_TABS.length - 1) setTab(PRODUCT_TABS[i + 1].id);
          }
          if (product.id !== null) router.refresh();
        }
      }
      setBusy(null);
    });
  };

  /** Puts every field back to how it was when the page opened (or was last saved). */
  const resetForm = () => {
    setForm(lastSaved.form);
    setMatrix(lastSaved.matrix);
    setLive(lastSaved.live);
    setErrors({});
    setResult(null);
    setDirty(false);
    setConfirmLeave(null);
  };

  const goBack = () => {
    if (dirty) setConfirmLeave("back");
    else router.push("/admin/products");
  };

  const runOther = (kind: "duplicate" | "delete") => {
    if (!savedId) return;
    const id = savedId;
    setBusy(kind);
    setResult(null);
    startTransition(async () => {
      const r = kind === "duplicate" ? await duplicateProduct(id) : await deleteProduct(id);
      setResult(r);
      setBusy(null);
      setConfirmDelete(false);
      if (r.ok && kind === "delete") router.push("/admin/products");
      if (r.ok && kind === "duplicate" && r.id) router.push(`/admin/products/${r.id}`);
    });
  };

  /* ---- categories ---- */
  const checkedCategoryIds = form.categories.map((c) => c.category_id);
  const toggleCategory = (id: string, on: boolean) => {
    const next = on
      ? [...form.categories, { category_id: id, is_primary: form.categories.length === 0 }]
      : form.categories.filter((c) => c.category_id !== id);
    if (next.length > 0 && !next.some((c) => c.is_primary)) next[0] = { ...next[0], is_primary: true };
    set("categories", next);
  };
  const setPrimary = (id: string) =>
    set(
      "categories",
      form.categories.map((c) => ({ ...c, is_primary: c.category_id === id })),
    );
  const mainCategories = choices.categories.filter((c) => c.parentName === null);
  const childrenOf = (name: string) => choices.categories.filter((c) => c.parentName === name);

  /* ---- pictures ---- */
  const moveImage = (index: number, dir: -1 | 1) => {
    const to = index + dir;
    if (to < 0 || to >= form.images.length) return;
    const next = [...form.images];
    [next[index], next[to]] = [next[to], next[index]];
    set("images", next);
  };

  /* ---- details (specs) ---- */
  const input = (name: keyof FormState) =>
    `mt-1 h-10 w-full rounded-[var(--radius-control)] border bg-background px-3 text-sm font-normal ${
      errors[name as string] ? "border-red-600" : "border-line"
    }`;
  const errorText = (key: string) =>
    errors[key] ? (
      <p id={`${key}-error`} className="mt-1 text-xs font-bold text-red-700">
        {errors[key]}
      </p>
    ) : null;
  const a11y = (key: string) => ({
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `${key}-error` : undefined,
  });

  const errorCount = Object.keys(errors).length;
  const errorCounts = countErrors(errors);
  const previewTitle = form.seo_title || form.name || "Product name";
  const previewDescription = form.seo_description || form.short_description || "A short description appears here.";

  return (
    <div>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit("save");
        }}
      >
        {/* Title and buttons stay at the top while scrolling */}
        <div className="z-30 -mx-4 mb-4 lg:sticky lg:top-16 border-b border-line bg-surface/95 px-4 pt-1 pb-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="min-w-0 font-heading text-2xl font-light text-primary sm:text-3xl">
              {isNew ? "Add product" : "Product"}
              {!isNew && (
                <span className="ml-2 text-lg sm:text-xl">
                  <span aria-hidden="true">» </span>
                  {form.name || "Untitled product"}
                </span>
              )}
            </h1>
            {!isNew && product.status === "published" && (
              <a href={`/products/${product.values.slug}`} target="_blank" rel="noopener noreferrer" className={adminIconButton} title="View on website">
                <AdminIcon name="globe" size={16} />
                <span className="sr-only">View on website (opens in a new tab)</span>
              </a>
            )}
            {!isNew && (
              <button type="button" onClick={() => runOther("duplicate")} disabled={pending} className={`${adminIconButton} ${busy === "duplicate" ? "animate-pulse" : ""}`} title="Make a copy">
                <AdminIcon name="copy" size={16} />
                <span className="sr-only">{busy === "duplicate" ? "Making a copy…" : "Make a copy"}</span>
              </button>
            )}
            {!isNew && canDelete && (
              <button type="button" onClick={() => setConfirmDelete(true)} disabled={pending} className={`${adminIconButton} hover:border-red-600 hover:text-red-600`} title="Delete">
                <AdminIcon name="trash" size={16} />
                <span className="sr-only">Delete</span>
              </button>
            )}

            <div className="ml-auto flex flex-wrap items-center gap-2">
              <span className="mr-1 flex items-center gap-2 text-sm font-bold text-foreground">
                On website
                <OnOffSwitch
                  on={live}
                  label="Show this product on the website"
                  onToggle={() => {
                    setLive((v) => !v);
                    setDirty(true);
                  }}
                  onTitle="On: visitors see this product after you save"
                  offTitle="Off: hidden from visitors after you save"
                  width="w-auto"
                />
              </span>
              <button type="submit" disabled={pending} aria-busy={busy === "save"} className={`${saveButton} bg-primary hover:bg-primary-strong`}>
                <AdminIcon name="check" size={16} /> {busy === "save" ? "Saving…" : "Save"}
              </button>
              <button type="button" disabled={pending} aria-busy={busy === "back"} onClick={() => submit("back")} className={`${saveButton} bg-sky-600 hover:bg-sky-700`}>
                <span aria-hidden="true">←</span> {busy === "back" ? "Saving…" : "Save & Back"}
              </button>
              <button type="button" disabled={pending} aria-busy={busy === "continue"} onClick={() => submit("continue")} className={`${saveButton} bg-sky-600 hover:bg-sky-700`}>
                <span aria-hidden="true">→</span> {busy === "continue" ? "Saving…" : "Save & Continue"}
              </button>
              <button type="button" disabled={pending || !dirty} onClick={() => setConfirmLeave("reset")} className={plainButton}>
                <span aria-hidden="true">↺</span> Reset
              </button>
              <button type="button" disabled={pending} onClick={goBack} className={plainButton}>
                <span aria-hidden="true">‹</span> Back
              </button>
            </div>
          </div>

          <div aria-live="polite" className="mt-2 empty:hidden">
            {result ? (
              <ActionMessage tone={toneFor(result)}>{result.message}</ActionMessage>
            ) : errorCount > 0 ? (
              <ActionMessage tone="error">Please fix the highlighted fields.</ActionMessage>
            ) : dirty ? (
              <p className="text-sm text-muted">You have unsaved changes.</p>
            ) : null}
          </div>
        </div>

        {product.hasDraft && (
          <p className="mb-4 rounded-[var(--radius-control)] bg-secondary-soft px-3 py-2 text-sm text-foreground">
            This product has changes saved earlier that are <strong>not on the website yet</strong>. Click <strong>Save</strong> to put them on the website.
          </p>
        )}

        <ProductTabBar tab={tab} onChange={setTab} errorCounts={errorCounts} />

        <div className="mt-6">
          <div role="tabpanel" id={`tab-details`} aria-labelledby={`tab-details-button`} hidden={tab !== "details"} className="space-y-6">
            <Card title="Basic details">
              <label className="block text-sm font-bold text-foreground">
                Product name <Required />
                <input value={form.name} onChange={(e) => setName(e.target.value)} className={input("name")} {...a11y("name")} />
              </label>
              {errorText("name")}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-bold text-foreground">
                    Product code
                    <input value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="e.g. VM-PS011" className={input("code")} />
                  </label>
                  {errorText("code")}
                </div>
                <div>
                  <label className="block text-sm font-bold text-foreground">
                    Web address <Required />
                    <span className="mt-1 flex items-center">
                      <span className="flex h-10 items-center rounded-l-[var(--radius-control)] border border-r-0 border-line bg-surface px-2 text-xs text-muted">
                        /products/
                      </span>
                      <input
                        value={form.slug}
                        onChange={(e) => {
                          setSlugTouched(true);
                          set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                        }}
                        className={`${input("slug")} mt-0 rounded-l-none`}
                        {...a11y("slug")}
                      />
                    </span>
                  </label>
                  {errorText("slug")}
                  {!errors.slug && slugTakenBy && (
                    <p className="mt-1 text-xs font-bold text-red-700">Another product already uses this web address.</p>
                  )}
                  {!isNew && product.values.slug !== form.slug && !errors.slug && (
                    <p className="mt-1 text-xs text-muted">The old address will send visitors here automatically.</p>
                  )}
                </div>
              </div>

              <label className="block text-sm font-bold text-foreground">
                Short description
                <textarea
                  value={form.short_description}
                  onChange={(e) => set("short_description", e.target.value)}
                  rows={2}
                  maxLength={500}
                  className={`${input("short_description")} h-auto py-2`}
                />
              </label>
              <p className="text-xs text-muted">Shown under the name in search results. {form.short_description.length}/500</p>
            </Card>

            <Card title="Category" description="Tick every category this product belongs to. The one marked Main decides where it is listed first and its breadcrumb.">
              <fieldset>
                <legend className="sr-only">Categories</legend>
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {mainCategories.map((main) => (
                    <li key={main.id} className="rounded-[var(--radius-control)] border border-line p-3">
                      <CategoryCheck
                        id={main.id}
                        name={main.name}
                        bold
                        checked={checkedCategoryIds.includes(main.id)}
                        primary={form.categories.some((c) => c.category_id === main.id && c.is_primary)}
                        onToggle={toggleCategory}
                        onPrimary={setPrimary}
                      />
                      {childrenOf(main.name).length > 0 && (
                        <ul className="mt-2 ml-6 space-y-1.5 border-l border-line pl-3">
                          {childrenOf(main.name).map((child) => (
                            <li key={child.id}>
                              <CategoryCheck
                                id={child.id}
                                name={child.name}
                                checked={checkedCategoryIds.includes(child.id)}
                                primary={form.categories.some((c) => c.category_id === child.id && c.is_primary)}
                                onToggle={toggleCategory}
                                onPrimary={setPrimary}
                              />
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              </fieldset>
              {errorText("categories")}
            </Card>
          </div>
          <div role="tabpanel" id={`tab-description`} aria-labelledby={`tab-description-button`} hidden={tab !== "description"} className="space-y-6">
            <Card title="Product details" description="The table on the product page, e.g. Colours, Sizes, Material.">
              <SpecRows specs={form.specs} errors={errors} onChange={(specs) => set("specs", specs)} />
            </Card>

            <section className="rounded-[var(--radius-card)] border border-line bg-background p-5 shadow-sm shadow-black/5">
              <RichTextEditor
                label="Full description"
                hint="The longer text on the product page."
                value={form.description}
                onChange={(html) => set("description", html)}
                error={errors.description}
              />
            </section>
          </div>
          <div role="tabpanel" id={`tab-pictures`} aria-labelledby={`tab-pictures-button`} hidden={tab !== "pictures"} className="space-y-6">
            <Card
              title="Pictures"
              description="The first picture is the main one, shown on product cards. Use the arrows to change the order, and Replace to swap a picture without changing its place."
            >
              {form.images.length === 0 ? (
                <p className="rounded-[var(--radius-control)] border border-dashed border-line p-6 text-center text-sm text-muted">
                  No pictures yet.
                </p>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {form.images.map((img, i) => {
                    const media = imagesById.get(img.media_id);
                    return (
                      <li key={img.media_id} className="rounded-[var(--radius-control)] border border-line p-2">
                        <div className="relative aspect-square overflow-hidden rounded bg-surface">
                          {media && <Image src={media.src} alt="" fill sizes="200px" unoptimized={media.isSvg} className="object-contain" />}
                          {i === 0 && (
                            <span className="absolute top-1 left-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-bold text-on-secondary">
                              Main picture
                            </span>
                          )}
                        </div>
                        <label className="mt-2 block text-xs font-bold text-foreground">
                          Description (for Google and screen readers)
                          <input
                            value={img.alt_text}
                            placeholder={media?.alt || "e.g. Navy polo shirt with embroidered logo"}
                            onChange={(e) =>
                              set(
                                "images",
                                form.images.map((x, j) => (j === i ? { ...x, alt_text: e.target.value } : x)),
                              )
                            }
                            className="mt-1 h-9 w-full rounded-[var(--radius-control)] border border-line px-2 text-xs font-normal"
                          />
                        </label>
                        <div className="mt-2 flex flex-wrap items-center gap-1 text-xs">
                          <SmallButton onClick={() => moveImage(i, -1)} disabled={i === 0} label={`Move picture ${i + 1} earlier`}>
                            ←
                          </SmallButton>
                          <SmallButton onClick={() => moveImage(i, 1)} disabled={i === form.images.length - 1} label={`Move picture ${i + 1} later`}>
                            →
                          </SmallButton>
                          <span className="ml-auto flex gap-1">
                            <button
                              type="button"
                              onClick={() => setReplaceIndex(i)}
                              className="rounded px-2 py-1 font-bold text-primary hover:bg-primary-soft"
                            >
                              Replace<span className="sr-only"> picture {i + 1}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => set("images", form.images.filter((_, j) => j !== i))}
                              className="rounded px-2 py-1 font-bold text-red-700 hover:bg-red-50"
                            >
                              Remove<span className="sr-only"> picture {i + 1}</span>
                            </button>
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              {errorText("images")}
              <button type="button" onClick={() => setPickerOpen(true)} className={buttonClasses("outline", "sm")}>
                + Add picture
              </button>
              <ImagePickerDialog
                open={pickerOpen}
                images={choices.images}
                uploadFolder="products"
                selectedIds={form.images.map((i) => i.media_id)}
                onPick={(img) => set("images", [...form.images, { media_id: img.id, alt_text: "" }])}
                onClose={() => setPickerOpen(false)}
              />
              <ImagePickerDialog
                open={replaceIndex !== null}
                title={replaceIndex === 0 ? "Choose the new main picture" : `Choose the new picture ${(replaceIndex ?? 0) + 1}`}
                images={choices.images}
                uploadFolder="products"
                selectedIds={form.images.map((i) => i.media_id)}
                onPick={(img) => {
                  if (replaceIndex === null) return;
                  // Same place in the order; the description is cleared because it described the old picture.
                  set("images", form.images.map((x, j) => (j === replaceIndex ? { media_id: img.id, alt_text: "" } : x)));
                  setReplaceIndex(null);
                }}
                onClose={() => setReplaceIndex(null)}
              />
            </Card>
          </div>
          <div role="tabpanel" id={`tab-price`} aria-labelledby={`tab-price-button`} hidden={tab !== "price"} className="space-y-6">
            <Card title="Price & ordering">
              <label className="block text-sm font-bold text-foreground">
                “From” price per piece (incl. {tax.label})
                <span className="mt-1 flex items-center gap-2">
                  <span className="text-sm text-muted">{currencySymbol}</span>
                  <input
                    value={form.price_from}
                    onChange={(e) => set("price_from", e.target.value.replace(/[^\d.]/g, ""))}
                    inputMode="decimal"
                    placeholder="e.g. 12.00"
                    className={`${input("price_from")} mt-0`}
                    {...a11y("price_from")}
                  />
                </span>
              </label>
              {errorText("price_from")}
              <p className="text-xs text-muted">Shown on product cards as “From {currencySymbol}12.00 /pc”. Leave empty to show “Request a quote”.</p>

              <label className="block text-sm font-bold text-foreground">
                Minimum order (pieces)
                <input
                  value={form.min_order_qty}
                  onChange={(e) => set("min_order_qty", e.target.value.replace(/[^\d]/g, ""))}
                  inputMode="numeric"
                  placeholder="e.g. 20"
                  className={input("min_order_qty")}
                  {...a11y("min_order_qty")}
                />
              </label>
              {errorText("min_order_qty")}

              <label className="block text-sm font-bold text-foreground">
                Lead time
                <input value={form.lead_time} onChange={(e) => set("lead_time", e.target.value)} placeholder="e.g. 7–14 working days" className={input("lead_time")} />
              </label>

            </Card>

            <Card
              title="Instant Price Quote"
              description="Prices by quantity and logo option. Visitors pick a quantity and logo, and see their price straight away."
            >
              <PriceMatrixEditor value={matrix} onChange={(m) => { setMatrix(m); setDirty(true); }} tax={tax} currencySymbol={currencySymbol} errors={errors} />
              {errorText("price_options")}
            </Card>
          </div>
          <div role="tabpanel" id={`tab-settings`} aria-labelledby={`tab-settings-button`} hidden={tab !== "settings"} className="space-y-6">
            <Card title="Status">
              <p className="text-sm text-foreground">{isNew ? "New product, not saved yet" : <StatusBadge status={product.status} />}</p>
              {!isNew && product.updatedAt && (
                <p className="text-xs text-muted">Last changed {new Date(product.updatedAt).toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric" })}</p>
              )}
              <p className="text-xs text-muted">
                <strong>Save</strong> puts your changes on the website straight away when the product is switched <strong>On</strong> (top of the
                screen). Switch it <strong>Off</strong> to hide it from visitors; your details stay saved.
              </p>
            </Card>

            <Card title="Collections" description="Groups like Best Sellers or New Arrivals.">
              <fieldset className="space-y-1.5">
                <legend className="sr-only">Collections</legend>
                {choices.collections.map((t) => (
                  <label key={t.id} className="flex items-center gap-2 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={form.tag_ids.includes(t.id)}
                      onChange={(e) => set("tag_ids", e.target.checked ? [...form.tag_ids, t.id] : form.tag_ids.filter((x) => x !== t.id))}
                      className="size-4 accent-primary"
                    />
                    {t.name}
                  </label>
                ))}
              </fieldset>
            </Card>

            <Card title="Badge & sorting">
              <label className="block text-sm font-bold text-foreground">
                Badge
                <input value={form.badge} onChange={(e) => set("badge", e.target.value)} placeholder="e.g. Best Seller, Custom-Made" maxLength={40} className={input("badge")} />
              </label>
              <p className="text-xs text-muted">A small label on the product picture. Leave empty for none.</p>

              <label className="flex items-center gap-2 text-sm text-foreground">
                <input type="checkbox" checked={form.is_featured} onChange={(e) => set("is_featured", e.target.checked)} className="size-4 accent-primary" />
                Show first when sorting by “Featured”
              </label>
            </Card>
          </div>
          <div role="tabpanel" id={`tab-google`} aria-labelledby={`tab-google-button`} hidden={tab !== "google"} className="space-y-6">
            <Card title="Google search" description="How this product can appear in Google. Leave empty to use the name and short description.">
              <label className="block text-sm font-bold text-foreground">
                Google title
                <input value={form.seo_title} onChange={(e) => set("seo_title", e.target.value)} maxLength={120} placeholder={form.name} className={input("seo_title")} />
              </label>
              <p className="text-xs text-muted">{form.seo_title.length}/60 recommended</p>
              <label className="block text-sm font-bold text-foreground">
                Google description
                <textarea
                  value={form.seo_description}
                  onChange={(e) => set("seo_description", e.target.value)}
                  rows={3}
                  maxLength={320}
                  placeholder={form.short_description}
                  className={`${input("seo_description")} h-auto py-2`}
                />
              </label>
              <p className="text-xs text-muted">{form.seo_description.length}/155 recommended</p>
              <div className="rounded-[var(--radius-control)] border border-line bg-surface p-4" aria-label="Google preview">
                <p className="text-xs text-muted">Preview</p>
                <p className="mt-1 truncate text-base text-[#1a0dab]">{previewTitle} | VMOM</p>
                <p className="truncate text-xs text-emerald-800">/products/{form.slug || "web-address"}</p>
                <p className="mt-0.5 line-clamp-2 text-sm text-foreground">{previewDescription}</p>
              </div>
            </Card>
          </div>
        </div>

      </form>

      <ConfirmDialog
        open={confirmLeave !== null}
        title={confirmLeave === "reset" ? "Undo your changes?" : "Leave without saving?"}
        confirmLabel={confirmLeave === "reset" ? "Yes, undo changes" : "Yes, leave"}
        danger
        onConfirm={() => (confirmLeave === "reset" ? resetForm() : (setDirty(false), router.push("/admin/products")))}
        onClose={() => setConfirmLeave(null)}
      >
        {confirmLeave === "reset"
          ? "Everything you changed since the last save goes back to how it was."
          : "The changes you made since the last save will be lost."}
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete "${form.name}"?`}
        confirmLabel="Yes, delete"
        danger
        busy={busy === "delete"}
        onConfirm={() => runOther("delete")}
        onClose={() => setConfirmDelete(false)}
      >
        The product is removed from the website and cannot be brought back. Its pictures stay in the media library.
      </ConfirmDialog>
    </div>
  );
}

function Card({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="space-y-3 overflow-hidden rounded-[var(--radius-card)] border border-line bg-background p-5 shadow-sm shadow-black/5">
      <div className="-mx-5 -mt-5 mb-4 border-b border-line bg-surface px-5 py-3">
        <h2 className="font-heading text-base font-bold text-primary">{title}</h2>
        {description && <p className="text-xs text-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Required() {
  return (
    <span className="text-red-700" aria-hidden="true">
      *
    </span>
  );
}

function SmallButton({ onClick, disabled, label, children }: { onClick: () => void; disabled: boolean; label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="rounded px-2 py-1 font-bold text-primary hover:bg-primary-soft disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function CategoryCheck({
  id,
  name,
  checked,
  primary,
  onToggle,
  onPrimary,
  bold = false,
}: {
  id: string;
  name: string;
  bold?: boolean;
  checked: boolean;
  primary: boolean;
  onToggle: (id: string, on: boolean) => void;
  onPrimary: (id: string) => void;
}) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <label className={`flex flex-1 items-center gap-2 text-foreground ${bold ? "font-bold" : ""}`}>
        <input type="checkbox" checked={checked} onChange={(e) => onToggle(id, e.target.checked)} className="size-4 accent-primary" />
        {name}
      </label>
      {checked &&
        (primary ? (
          <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-bold text-on-secondary">Main</span>
        ) : (
          <button type="button" onClick={() => onPrimary(id)} className="text-xs font-bold text-primary hover:underline">
            Make main<span className="sr-only"> category: {name}</span>
          </button>
        ))}
    </div>
  );
}

function withoutKey(errors: Record<string, string>, key: string): Record<string, string> {
  const next = { ...errors };
  delete next[key];
  return next;
}

/* ---------------- tabs ---------------- */

type ProductTab = "details" | "description" | "pictures" | "price" | "settings" | "google";

/** The tabs, their icons, and which form fields live on each (to count errors per tab). */
const PRODUCT_TABS: { id: ProductTab; label: string; icon: AdminIconName; fields: string[] }[] = [
  { id: "details", label: "Details", icon: "pencil", fields: ["name", "code", "slug", "short_description", "categories"] },
  { id: "description", label: "Description", icon: "file", fields: ["specs", "description"] },
  { id: "pictures", label: "Pictures", icon: "image", fields: ["images"] },
  { id: "price", label: "Price", icon: "dollar", fields: ["price_from", "min_order_qty", "lead_time", "price_options"] },
  { id: "settings", label: "Settings", icon: "settings", fields: ["tag_ids", "badge", "is_featured"] },
  { id: "google", label: "Google", icon: "search", fields: ["seo_title", "seo_description", "og_image_id"] },
];

function countErrors(errors: Record<string, string>): Record<ProductTab, number> {
  const counts = { details: 0, description: 0, pictures: 0, price: 0, settings: 0, google: 0 };
  for (const key of Object.keys(errors)) {
    const field = key.split(".")[0];
    const t = PRODUCT_TABS.find((x) => x.fields.includes(field));
    counts[t?.id ?? "details"] += 1;
  }
  return counts;
}

/** Row of tabs with an icon above each name, like a folder's index tabs. */
function ProductTabBar({ tab, onChange, errorCounts }: { tab: ProductTab; onChange: (t: ProductTab) => void; errorCounts: Record<ProductTab, number> }) {
  const move = (e: KeyboardEvent, i: number) => {
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const t = PRODUCT_TABS[(next + PRODUCT_TABS.length) % PRODUCT_TABS.length];
    onChange(t.id);
    document.getElementById(`tab-${t.id}-button`)?.focus();
  };
  return (
    <div role="tablist" aria-label="Product sections" className="flex gap-1 overflow-x-auto border-b border-line">
      {PRODUCT_TABS.map((t, i) => {
        const active = t.id === tab;
        const count = errorCounts[t.id];
        return (
          <button
            key={t.id}
            id={`tab-${t.id}-button`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={`tab-${t.id}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => move(e, i)}
            className={`relative -mb-px flex min-w-24 shrink-0 flex-col items-center gap-1 rounded-t-[4px] border px-4 pt-3 pb-2 text-sm ${
              active
                ? "border-line border-t-primary border-b-background bg-background font-bold text-primary shadow-[inset_0_2px_0_var(--color-primary)]"
                : "border-line bg-surface text-muted hover:bg-background hover:text-primary"
            }`}
          >
            <AdminIcon name={t.icon} size={20} />
            {t.label}
            {count > 0 && (
              <span className="absolute top-1 right-1 flex min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] leading-[18px] font-bold text-white">
                {count}
                <span className="sr-only"> {count === 1 ? "problem" : "problems"}</span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* Header buttons, like the reference design: solid coloured Save buttons and plain Reset / Back. */
const saveButton =
  "inline-flex h-9 items-center gap-1.5 rounded-[4px] px-3 text-sm font-bold text-white shadow-sm transition-colors disabled:opacity-60";
const plainButton =
  "inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-line bg-background px-3 text-sm font-bold text-muted hover:border-primary hover:text-primary disabled:opacity-50";

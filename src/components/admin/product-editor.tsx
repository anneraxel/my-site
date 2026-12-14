"use client";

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
  setProductSortOrder,
  type ProductActionResult,
} from "@/lib/actions/products";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatusBadge } from "./status-badge";
import { OnOffSwitch } from "./on-off-switch";
import { AdminIcon, type AdminIconName } from "./admin-icons";
import { adminIconButton } from "./admin-table";
import { ActionMessage, toneFor } from "./action-message";
import { RichTextEditor } from "./rich-text-editor";
import { SpecRows } from "./spec-rows";
import { useWithUploaded } from "./image-picker";
import { ProductPictures } from "./product-pictures";
import { PriceMatrixEditor, fromMatrix, toMatrix, type PriceMatrix } from "./price-matrix";
import type { ProductTab } from "@/lib/admin/product-tabs";

export interface ProductEditorProps {
  product: {
    id: string | null;
    status: ContentStatus;
    updatedAt: string | null;
    /** Saved changes that are not on the website yet. */
    hasDraft?: boolean;
    /** The Sort number (lower comes first on the website). */
    sortOrder?: number;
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
  /** Which tab to open first (from ?tab=… in the address). */
  initialTab?: ProductTab;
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
export function ProductEditor({ product, choices, tax, currencySymbol, canDelete, initialTab }: ProductEditorProps) {
  const router = useRouter();
  // The product's id once it exists (a new product gets one on its first save).
  const [savedId, setSavedId] = useState<string | null>(product.id);
  const isNew = savedId === null;
  // On website: new products start On; existing ones keep their current state.
  const [live, setLive] = useState(product.id === null || product.status === "published");
  const [confirmLeave, setConfirmLeave] = useState<"reset" | "back" | null>(null);
  const [form, setForm] = useState<FormState>(() => toFormState(product.values));
  const [matrix, setMatrix] = useState<PriceMatrix>(() => toMatrix(product.values.price_options));
  // The Sort number is saved separately from the rest (it isn't part of the product's saved versions).
  const [sort, setSort] = useState(String(product.sortOrder ?? 0));
  /** How the form looked at the last save (or when the page opened): what Reset goes back to. */
  const [lastSaved, setLastSaved] = useState(() => ({
    form: toFormState(product.values),
    matrix: toMatrix(product.values.price_options),
    live: product.id === null || product.status === "published",
    sort: String(product.sortOrder ?? 0),
  }));
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [moreCategoriesOpen, setMoreCategoriesOpen] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ProductActionResult | null>(null);
  const [busy, setBusy] = useState<"save" | "back" | "continue" | "duplicate" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();
  const [dirty, setDirty] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [tab, setTab] = useState<ProductTab>(initialTab ?? "details");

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
    const errs: Record<string, string> = {};
    if (!local.success) for (const issue of local.error.issues) errs[issue.path.join(".")] ??= issue.message;
    const sortNumber = Number(sort.trim());
    if (sort.trim() === "" || !Number.isInteger(sortNumber) || sortNumber < 0 || sortNumber > 9999) {
      errs.sort_order = "Use a whole number from 0 to 9999";
    }
    if (slugTakenBy) errs.slug ??= "Another product already uses this web address";
    if (Object.keys(errs).length > 0) {
      showErrors(errs);
      setResult({ ok: false, message: "Please fix the highlighted fields." });
      return;
    }
    setErrors({});
    setBusy(then);
    startTransition(async () => {
      let r = await saveProduct({ id: savedId, values: values(), live });
      const productId = r.id ?? savedId;
      if (r.ok && productId && sortNumber !== Number(lastSaved.sort)) {
        const s = await setProductSortOrder({ id: productId, sortOrder: sortNumber });
        if (!s.ok) r = { ok: false, id: r.id, message: `Your changes were saved, but the Sort number wasn't: ${s.message}` };
      }
      setResult(r);
      if (!r.ok && r.fieldErrors) showErrors(r.fieldErrors);
      // A new product exists from now on (even if a later step failed): later saves update it.
      if (r.id && savedId === null) {
        setSavedId(r.id);
        window.history.replaceState(null, "", `/admin/products/${r.id}`);
      }
      if (r.ok) {
        setDirty(false);
        setLastSaved({ form, matrix, live, sort: String(sortNumber) });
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
    setSort(lastSaved.sort);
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

  /* ---- categories: one Default (the "main" one) plus any Associated ones ---- */
  const defaultCategoryId = form.categories.find((c) => c.is_primary)?.category_id ?? "";
  const setDefaultCategory = (id: string) => {
    const others = form.categories.filter((c) => !c.is_primary && c.category_id !== id);
    set("categories", id ? [{ category_id: id, is_primary: true }, ...others] : others);
  };
  const toggleAssociated = (id: string, on: boolean) =>
    set(
      "categories",
      on
        ? [...form.categories, { category_id: id, is_primary: false }]
        : form.categories.filter((c) => c.category_id !== id || c.is_primary),
    );
  const categoryCheckState = (id: string) => ({
    checked: id === defaultCategoryId || form.categories.some((c) => c.category_id === id && !c.is_primary),
    disabled: id === defaultCategoryId,
    note: id === defaultCategoryId ? "Default" : undefined,
    onToggle: toggleAssociated,
  });
  const associatedNames = form.categories
    .filter((c) => !c.is_primary)
    .map((c) => choices.categories.find((x) => x.id === c.category_id)?.name)
    .filter((n): n is string => Boolean(n));
  const mainCategories = choices.categories.filter((c) => c.parentName === null);
  const childrenOf = (name: string) => choices.categories.filter((c) => c.parentName === name);

  /* ---- pictures ---- */


  /* ---- details (specs) ---- */
  const input = (name: keyof FormState | "sort_order") =>
    `h-10 w-full rounded-[var(--radius-control)] border bg-background px-3 text-sm font-normal ${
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
        {/* Tabs, title and buttons stay at the top while scrolling */}
        <div className="z-30 -mx-4 mb-4 border-b border-line bg-surface/95 px-4 pt-2 pb-3 backdrop-blur sm:-mx-6 sm:px-6 lg:sticky lg:top-16 lg:-mx-8 lg:px-8">
          <ProductTabBar
            tab={tab}
            onChange={setTab}
            errorCounts={errorCounts}
            viewHref={!isNew && product.status === "published" ? `/products/${product.values.slug}` : null}
          />

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="min-w-0 font-heading text-2xl font-light text-primary sm:text-3xl">
              {isNew ? "Add Product" : "Edit Product"}
              {form.name && (
                <span className="ml-2 text-lg sm:text-xl">
                  <span aria-hidden="true">» </span>
                  {form.name}
                </span>
              )}
            </h1>
            <span
              title={live ? "On website" : "Hidden from the website"}
              className={`flex size-6 shrink-0 items-center justify-center rounded-full text-white ${live ? "bg-emerald-600" : "bg-red-600"}`}
            >
              <AdminIcon name={live ? "check" : "cross"} size={14} />
              <span className="sr-only">{live ? "On website" : "Hidden from the website"}</span>
            </span>
            {!isNew && product.status === "published" && (
              <a
                href={`/products/${product.values.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:text-primary-strong"
                title="View on website"
              >
                <AdminIcon name="eye" size={24} />
                <span className="sr-only">View on website (opens in a new tab)</span>
              </a>
            )}
            {!isNew && (
              <button type="button" onClick={() => runOther("duplicate")} disabled={pending} className={`inline-flex h-8 items-center gap-1.5 border border-line bg-background px-3 text-sm font-medium hover:border-primary hover:text-primary disabled:opacity-60 ${busy === "duplicate" ? "animate-pulse" : ""}`} title="Make a new product from the last saved version of this one">
                <AdminIcon name="copy" size={16} />
                {busy === "duplicate" ? "Duplicating…" : "Duplicate"}
              </button>
            )}
            {!isNew && canDelete && (
              <button type="button" onClick={() => setConfirmDelete(true)} disabled={pending} className={`${adminIconButton} hover:border-red-600 hover:text-red-600`} title="Delete">
                <AdminIcon name="trash" size={16} />
                <span className="sr-only">Delete</span>
              </button>
            )}

            <div className="ml-auto flex flex-wrap items-center gap-2">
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

        <div className="mt-6">
          <div role="tabpanel" id={`tab-details`} aria-labelledby={`tab-details-button`} hidden={tab !== "details"} className="space-y-6">
            <section className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-background shadow-sm shadow-black/5">
              <h2>
                <button
                  type="button"
                  aria-expanded={detailsOpen}
                  aria-controls="product-details-body"
                  onClick={() => setDetailsOpen((o) => !o)}
                  className="flex w-full items-center gap-2 border-b border-line bg-surface px-5 py-3 text-left font-heading text-base font-bold text-primary"
                >
                  <AdminIcon name="menu" size={16} />
                  Product Details
                  <span className="ml-auto flex size-7 items-center justify-center rounded-[4px] border border-line bg-background" title={detailsOpen ? "Fold away" : "Show"}>
                    <AdminIcon name="chevronDown" size={16} className={detailsOpen ? "rotate-180" : ""} />
                  </span>
                </button>
              </h2>

              <div id="product-details-body" hidden={!detailsOpen} className="space-y-5 p-5">
                <FieldRow label="Product Name" htmlFor="p-name" required>
                  <input id="p-name" value={form.name} onChange={(e) => setName(e.target.value)} className={input("name")} {...a11y("name")} />
                  {errorText("name")}
                </FieldRow>

                <FieldRow label="Product Code" htmlFor="p-code">
                  <input id="p-code" value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="e.g. VM-PS011" className={input("code")} {...a11y("code")} />
                  {errorText("code")}
                </FieldRow>

                <FieldRow label="URL" htmlFor="p-slug" required>
                  <span className="flex items-center">
                    <span className="flex h-10 items-center rounded-l-[var(--radius-control)] border border-r-0 border-line bg-surface px-2 text-xs text-muted">
                      /products/
                    </span>
                    <input
                      id="p-slug"
                      value={form.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                      }}
                      className={`${input("slug")} rounded-l-none`}
                      {...a11y("slug")}
                    />
                  </span>
                  {errorText("slug")}
                  {!errors.slug && slugTakenBy && (
                    <p className="mt-1 text-xs font-bold text-red-700">Another product already uses this web address.</p>
                  )}
                  <p className="mt-1 text-xs text-muted">
                    Must be different for every product. It is filled in from the product name; only small letters, numbers and dashes.
                  </p>
                  {!isNew && product.values.slug !== form.slug && !errors.slug && (
                    <p className="mt-1 text-xs font-bold text-primary">The old address will send visitors here automatically.</p>
                  )}
                </FieldRow>

                <FieldRow label="Short Description" htmlFor="p-short">
                  <textarea
                    id="p-short"
                    value={form.short_description}
                    onChange={(e) => set("short_description", e.target.value)}
                    rows={2}
                    maxLength={500}
                    className={`${input("short_description")} h-auto py-2`}
                  />
                  <p className="mt-1 text-xs text-muted">Shown under the name in search results. {form.short_description.length}/500</p>
                </FieldRow>

                <FieldRow label="Default Category" htmlFor="p-category" required>
                  <select
                    id="p-category"
                    value={form.categories.find((c) => c.is_primary)?.category_id ?? ""}
                    onChange={(e) => setDefaultCategory(e.target.value)}
                    className={input("categories")}
                    {...a11y("categories")}
                  >
                    <option value="">Choose a category…</option>
                    {mainCategories.map((main) => (
                      <optgroup key={main.id} label={main.name}>
                        <option value={main.id}>{main.name}</option>
                        {childrenOf(main.name).map((child) => (
                          <option key={child.id} value={child.id}>
                            {main.name} › {child.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  {errorText("categories")}
                  <p className="mt-1 text-xs text-muted">Where the product is listed first, and the path shown above its name.</p>
                </FieldRow>

                <FieldRow label="Associated Category" labelId="p-more-categories">
                  <button
                    type="button"
                    aria-labelledby="p-more-categories p-more-categories-value"
                    aria-expanded={moreCategoriesOpen}
                    aria-controls="p-more-categories-list"
                    onClick={() => setMoreCategoriesOpen((o) => !o)}
                    className={`${input("tag_ids")} flex items-center justify-between gap-2 text-left`}
                  >
                    <span id="p-more-categories-value" className="truncate">
                      {associatedNames.length === 0 ? "None selected" : associatedNames.join(", ")}
                    </span>
                    <AdminIcon name="chevronDown" size={16} className={`shrink-0 text-muted ${moreCategoriesOpen ? "rotate-180" : ""}`} />
                  </button>
                  <div
                    id="p-more-categories-list"
                    hidden={!moreCategoriesOpen}
                    className="mt-1 grid gap-3 rounded-[var(--radius-control)] border border-line p-3 sm:grid-cols-2 xl:grid-cols-3"
                  >
                    {mainCategories.map((main) => (
                      <fieldset key={main.id}>
                        <legend className="sr-only">{main.name}</legend>
                        <CategoryCheck id={main.id} name={main.name} bold {...categoryCheckState(main.id)} />
                        {childrenOf(main.name).length > 0 && (
                          <div className="mt-1.5 ml-2 space-y-1.5 border-l border-line pl-3">
                            {childrenOf(main.name).map((child) => (
                              <CategoryCheck key={child.id} id={child.id} name={child.name} {...categoryCheckState(child.id)} />
                            ))}
                          </div>
                        )}
                      </fieldset>
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-muted">Other categories the product also appears in.</p>
                </FieldRow>

                <FieldRow label="Sort" htmlFor="p-sort">
                  <input
                    id="p-sort"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={9999}
                    step={1}
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value);
                      setDirty(true);
                      if (errors.sort_order) setErrors((x) => withoutKey(x, "sort_order"));
                    }}
                    className={`${input("sort_order")} max-w-28`}
                    {...a11y("sort_order")}
                  />
                  {errorText("sort_order")}
                  <p className="mt-1 text-xs text-muted">Lower numbers show first on the website.</p>
                </FieldRow>

                <FieldRow label="Status" labelId="p-status">
                  <div className="flex h-10 items-center gap-3">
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
                    <span className="text-sm text-muted">
                      {live ? "On: shown on the website after you click Save" : "Off: hidden from visitors after you click Save"}
                    </span>
                  </div>
                </FieldRow>
              </div>
            </section>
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
              description="The first picture is the main one, shown on product cards. Drag pictures to change their order, or drop a file on a picture to replace it."
            >
              <ProductPictures
                pictures={form.images}
                imagesById={imagesById}
                libraryImages={choices.images}
                error={errors.images}
                onChange={(images) => set("images", images)}
              />
            </Card>
          </div>
          <div role="tabpanel" id={`tab-price`} aria-labelledby={`tab-price-button`} hidden={tab !== "price"} className="space-y-6">
            <Card title="Price & ordering">
              <FieldRow label={`“From” Price (incl. ${tax.label})`} htmlFor="p-price">
                <span className="flex items-center gap-2">
                  <span className="text-sm text-muted">{currencySymbol}</span>
                  <input
                    id="p-price"
                    value={form.price_from}
                    onChange={(e) => set("price_from", e.target.value.replace(/[^\d.]/g, ""))}
                    inputMode="decimal"
                    placeholder="e.g. 12.00"
                    className={`${input("price_from")} max-w-48`}
                    {...a11y("price_from")}
                  />
                </span>
                {errorText("price_from")}
                <p className="mt-1 text-xs text-muted">Per piece. Shown on product cards as “From {currencySymbol}12.00 /pc”. Leave empty to show “Request a quote”.</p>
              </FieldRow>

              <FieldRow label="Minimum Order" htmlFor="p-moq">
                <input
                  id="p-moq"
                  value={form.min_order_qty}
                  onChange={(e) => set("min_order_qty", e.target.value.replace(/[^\d]/g, ""))}
                  inputMode="numeric"
                  placeholder="e.g. 20"
                  className={`${input("min_order_qty")} max-w-48`}
                  {...a11y("min_order_qty")}
                />
                {errorText("min_order_qty")}
                <p className="mt-1 text-xs text-muted">In pieces.</p>
              </FieldRow>

              <FieldRow label="Lead Time" htmlFor="p-lead">
                <input id="p-lead" value={form.lead_time} onChange={(e) => set("lead_time", e.target.value)} placeholder="e.g. 7–14 working days" className={input("lead_time")} />
              </FieldRow>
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
                <strong>Save</strong> puts your changes on the website straight away when the product is switched <strong>On</strong> (Edit tab ›
                Status). Switch it <strong>Off</strong> to hide it from visitors; your details stay saved.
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
              <FieldRow label="Badge" htmlFor="p-badge">
                <input id="p-badge" value={form.badge} onChange={(e) => set("badge", e.target.value)} placeholder="e.g. Best Seller, Custom-Made" maxLength={40} className={input("badge")} />
                <p className="mt-1 text-xs text-muted">A small label on the product picture. Leave empty for none.</p>
              </FieldRow>

              <FieldRow label="Featured" labelId="p-featured">
                <label className="flex h-10 items-center gap-2 text-sm text-foreground">
                  <input type="checkbox" checked={form.is_featured} onChange={(e) => set("is_featured", e.target.checked)} className="size-4 accent-primary" />
                  Show first when sorting by “Featured”
                </label>
              </FieldRow>
            </Card>
          </div>
          <div role="tabpanel" id={`tab-google`} aria-labelledby={`tab-google-button`} hidden={tab !== "google"} className="space-y-6">
            <Card title="Google search" description="How this product can appear in Google. Leave empty to use the name and short description.">
              <FieldRow label="Google Title" htmlFor="p-seo-title">
                <input id="p-seo-title" value={form.seo_title} onChange={(e) => set("seo_title", e.target.value)} maxLength={120} placeholder={form.name} className={input("seo_title")} />
                <p className="mt-1 text-xs text-muted">{form.seo_title.length}/60 recommended</p>
              </FieldRow>
              <FieldRow label="Google Description" htmlFor="p-seo-description">
                <textarea
                  id="p-seo-description"
                  value={form.seo_description}
                  onChange={(e) => set("seo_description", e.target.value)}
                  rows={3}
                  maxLength={320}
                  placeholder={form.short_description}
                  className={`${input("seo_description")} h-auto py-2`}
                />
                <p className="mt-1 text-xs text-muted">{form.seo_description.length}/155 recommended</p>
              </FieldRow>
              <FieldRow label="Preview" labelId="p-seo-preview">
                <div className="rounded-[var(--radius-control)] border border-line bg-surface p-4">
                  <p className="truncate text-base text-[#1a0dab]">{previewTitle} | VMOM</p>
                  <p className="truncate text-xs text-emerald-800">/products/{form.slug || "web-address"}</p>
                  <p className="mt-0.5 line-clamp-2 text-sm text-foreground">{previewDescription}</p>
                </div>
              </FieldRow>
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
    <section className="space-y-4 overflow-hidden rounded-[var(--radius-card)] border border-line bg-background p-5 shadow-sm shadow-black/5">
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


function CategoryCheck({
  id,
  name,
  checked,
  disabled = false,
  note,
  onToggle,
  bold = false,
}: {
  id: string;
  name: string;
  bold?: boolean;
  checked: boolean;
  disabled?: boolean;
  note?: string;
  onToggle: (id: string, on: boolean) => void;
}) {
  return (
    <label className={`flex items-center gap-2 text-sm text-foreground ${bold ? "font-bold" : ""} ${disabled ? "opacity-70" : ""}`}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onToggle(id, e.target.checked)}
        className="size-4 accent-primary"
      />
      {name}
      {note && <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-bold text-on-secondary">{note}</span>}
    </label>
  );
}

/**
 * One form line: the name on the left (right-aligned), the box on the right,
 * like the reference admin. On phones the name sits above the box.
 * Use htmlFor for a single input, or labelId for a group (switch, tick list).
 */
function FieldRow({
  label,
  htmlFor,
  labelId,
  required = false,
  children,
}: {
  label: string;
  htmlFor?: string;
  labelId?: string;
  required?: boolean;
  children: ReactNode;
}) {
  const text = (
    <>
      {label}
      {required && (
        <>
          {" "}
          <Required />
        </>
      )}
    </>
  );
  const labelClass = "text-sm font-bold text-foreground sm:pt-2.5 sm:text-right";
  return (
    <div className="grid gap-1 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-x-5 lg:grid-cols-[12rem_minmax(0,1fr)]">
      {htmlFor ? (
        <label htmlFor={htmlFor} className={labelClass}>
          {text}
        </label>
      ) : (
        <span id={labelId} className={labelClass}>
          {text}
        </span>
      )}
      <div role={labelId ? "group" : undefined} aria-labelledby={labelId} className="min-w-0">
        {children}
      </div>
    </div>
  );
}

function withoutKey(errors: Record<string, string>, key: string): Record<string, string> {
  const next = { ...errors };
  delete next[key];
  return next;
}

/* ---------------- tabs ---------------- */


/** The tabs, their icons, and which form fields live on each (to count errors per tab). */
const PRODUCT_TABS: { id: ProductTab; label: string; icon: AdminIconName; fields: string[] }[] = [
  { id: "details", label: "Edit", icon: "pencil", fields: ["name", "code", "slug", "short_description", "categories", "sort_order"] },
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

/**
 * Row of tabs with an icon above each name, like a folder's index tabs.
 * "View" (first) opens the product on the website when it is switched on.
 */
function ProductTabBar({
  tab,
  onChange,
  errorCounts,
  viewHref,
}: {
  tab: ProductTab;
  onChange: (t: ProductTab) => void;
  errorCounts: Record<ProductTab, number>;
  viewHref: string | null;
}) {
  const move = (e: KeyboardEvent, i: number) => {
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const t = PRODUCT_TABS[(next + PRODUCT_TABS.length) % PRODUCT_TABS.length];
    onChange(t.id);
    document.getElementById(`tab-${t.id}-button`)?.focus();
  };
  return (
    <div className="flex overflow-x-auto border-b border-line">
      {viewHref ? (
        <a
          href={viewHref}
          target="_blank"
          rel="noopener noreferrer"
          title="View on website"
          className={`${tabClass} border-line bg-surface text-muted hover:bg-background hover:text-primary`}
        >
          <AdminIcon name="eye" size={18} />
          View
          <span className="sr-only"> on website (opens in a new tab)</span>
        </a>
      ) : (
        <span
          title="Switch the product On and save it to view it on the website"
          className={`${tabClass} cursor-not-allowed border-line bg-surface text-muted/60`}
        >
          <AdminIcon name="eye" size={18} />
          View
        </span>
      )}
      <div role="tablist" aria-label="Product sections" className="flex">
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
            className={`${tabClass} ${
              active
                ? "border-line border-t-primary border-b-background bg-background font-bold text-primary shadow-[inset_0_2px_0_var(--color-primary)]"
                : "border-line bg-surface text-muted hover:bg-background hover:text-primary"
            }`}
          >
            <AdminIcon name={t.icon} size={18} />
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
    </div>
  );
}

/** One tab: icon above the name, joined to its neighbours like the reference. */
const tabClass = "relative -mb-px -ml-px flex min-w-20 shrink-0 flex-col items-center gap-0.5 border px-3 pt-2 pb-1.5 text-xs first:ml-0";

/* Header buttons, like the reference design: solid coloured Save buttons and plain Reset / Back. */
const saveButton =
  "inline-flex h-9 items-center gap-1.5 rounded-[4px] px-3 text-sm font-bold text-white shadow-sm transition-colors disabled:opacity-60";
const plainButton =
  "inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-line bg-background px-3 text-sm font-bold text-muted hover:border-primary hover:text-primary disabled:opacity-50";

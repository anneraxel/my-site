"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ImageData } from "@/lib/data/media";
import { saveCategory, saveCollection, deleteCategory, deleteCollection } from "@/lib/actions/catalog";
import {
  categoryFormSchema,
  collectionFormSchema,
  type CategoryFormValues,
  type CollectionFormValues,
} from "@/lib/validation/catalog";
import { slugify } from "@/lib/validation/product";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AdminPageHeader } from "./page-header";
import {
  Card,
  CheckboxField,
  ImageField,
  PrimaryButton,
  SaveBar,
  SelectField,
  TextArea,
  TextField,
  errorsFrom,
  useAdminAction,
  type Errors,
} from "./form-fields";

type Props =
  | {
      kind: "category";
      id: string | null;
      initial: CategoryFormValues;
      parents: { id: string; name: string }[];
      hasChildren: boolean;
      images: ImageData[];
      takenSlugs: { id: string; slug: string }[];
      canDelete: boolean;
    }
  | {
      kind: "collection";
      id: string | null;
      initial: CollectionFormValues;
      takenSlugs: { id: string; slug: string }[];
      canDelete: boolean;
    };

/** Add or edit a category or a collection. */
export function CatalogItemEditor(props: Props) {
  const router = useRouter();
  const isNew = props.id === null;
  const noun = props.kind === "category" ? "category" : "collection";
  const base = props.kind === "category" ? "/admin/categories" : "/admin/collections";
  const publicBase = props.kind === "category" ? "/category/" : "/collections/";

  const [values, setValues] = useState<CategoryFormValues | CollectionFormValues>(props.initial);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [errors, setErrors] = useState<Errors>({});
  const [dirty, setDirty] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { result, setResult, busy, pending, run } = useAdminAction();

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (patch: Partial<CategoryFormValues & CollectionFormValues>) => {
    setValues((v) => ({ ...v, ...patch }));
    setDirty(true);
  };
  const taken = props.takenSlugs.find((t) => t.slug === values.slug && t.id !== props.id);

  const save = () => {
    const schema = props.kind === "category" ? categoryFormSchema : collectionFormSchema;
    const parsed = schema.safeParse(values);
    const errs = parsed.success ? {} : errorsFrom(parsed.error.issues);
    if (taken) errs.slug = `Another ${noun} already uses this web address`;
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setResult({ ok: false, message: "Please fix the highlighted fields." });
      return;
    }
    run(
      "save",
      () => (props.kind === "category" ? saveCategory({ id: props.id, values }) : saveCollection({ id: props.id, values })),
      (r) => {
        if (!r.ok && r.fieldErrors) setErrors(r.fieldErrors);
        if (r.ok) {
          setDirty(false);
          router.push(base);
        }
      },
    );
  };

  const remove = () =>
    run(
      "delete",
      () => (props.kind === "category" ? deleteCategory(props.id) : deleteCollection(props.id)),
      (r) => {
        setConfirming(false);
        if (r.ok) router.push(base);
      },
    );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={isNew ? `Add ${noun}` : values.name || `Untitled ${noun}`}
        back={{ href: base, label: props.kind === "category" ? "All categories" : "All collections" }}
      />
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="space-y-6"
      >
        <Card title="Details">
          <TextField
            label="Name"
            required
            value={values.name}
            maxLength={props.kind === "category" ? 120 : 80}
            error={errors.name}
            onChange={(name) => set({ name, ...(slugTouched ? {} : { slug: slugify(name) }) })}
          />
          <TextField
            label="Web address"
            required
            prefix={publicBase}
            value={values.slug}
            error={errors.slug ?? (taken ? `Another ${noun} already uses this web address` : undefined)}
            hint={!isNew && props.initial.slug !== values.slug ? "Links to the old address will be sent here automatically." : undefined}
            onChange={(slug) => {
              setSlugTouched(true);
              set({ slug: slug.toLowerCase().replace(/[^a-z0-9-]/g, "-") });
            }}
          />
          <TextArea
            label="Description"
            rows={3}
            maxLength={props.kind === "category" ? 5000 : 2000}
            value={values.description}
            error={errors.description}
            hint={`Shown at the top of the ${noun} page.`}
            onChange={(description) => set({ description })}
          />
          {props.kind === "category" && (
            <>
              <SelectField
                label="Inside which category?"
                value={(values as CategoryFormValues).parent_id ?? ""}
                onChange={(v) => set({ parent_id: v || null })}
                options={[
                  { value: "", label: "None: this is a main category" },
                  ...props.parents.filter((p) => p.id !== props.id).map((p) => ({ value: p.id, label: p.name })),
                ]}
                error={errors.parent_id}
                hint={
                  props.hasChildren
                    ? "This category has subcategories, so it must stay a main category (only two levels are allowed)."
                    : "Choose a main category to make this a subcategory."
                }
              />
              <ImageField
                label="Picture"
                value={(values as CategoryFormValues).image_id}
                onChange={(image_id) => set({ image_id })}
                images={props.images}
                hint="Shown in the round category pictures and in menus."
              />
            </>
          )}
          {props.kind === "collection" && (
            <SelectField
              label="Layout"
              value={(values as CollectionFormValues).layout}
              onChange={(v) => set({ layout: v as "grid" | "ranked" })}
              options={[
                { value: "grid", label: "Grid of products" },
                { value: "ranked", label: "Numbered ranking (e.g. Best Seller #1, #2 …)" },
              ]}
            />
          )}
          <CheckboxField
            label={`Show this ${noun} on the website`}
            checked={values.is_visible}
            onChange={(is_visible) => set({ is_visible })}
            hint="Untick to hide it from menus and pages without deleting it."
          />
        </Card>

        <Card title="Google search" description="Leave empty to use the name and description.">
          <TextField label="Google title" value={values.seo_title} maxLength={120} error={errors.seo_title} onChange={(seo_title) => set({ seo_title })} hint={`${values.seo_title.length}/60 recommended`} />
          <TextArea
            label="Google description"
            rows={2}
            maxLength={320}
            value={values.seo_description}
            error={errors.seo_description}
            onChange={(seo_description) => set({ seo_description })}
            hint={`${values.seo_description.length}/155 recommended`}
          />
        </Card>

        <SaveBar result={result} errorCount={Object.keys(errors).length} dirty={dirty}>
          {!isNew && props.canDelete && (
            <button type="button" onClick={() => setConfirming(true)} disabled={pending} className={buttonClasses("ghost", "md", "text-red-700 hover:bg-red-50")}>
              Delete
            </button>
          )}
          <PrimaryButton type="submit" busy={busy === "save"} busyLabel="Saving…" disabled={pending}>
            Save
          </PrimaryButton>
        </SaveBar>
      </form>
      <ConfirmDialog
        open={confirming}
        title={`Delete "${values.name}"?`}
        confirmLabel="Yes, delete"
        danger
        busy={busy === "delete"}
        onConfirm={remove}
        onClose={() => setConfirming(false)}
      >
        {props.kind === "category"
          ? "A category can only be deleted when it has no products and no subcategories."
          : "The products stay; they are only taken out of this collection."}
      </ConfirmDialog>
    </div>
  );
}

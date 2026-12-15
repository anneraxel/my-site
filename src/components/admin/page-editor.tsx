"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ContentStatus } from "@/lib/types";
import type { SectionChoices } from "@/lib/data/admin";
import { SECTION_TYPE_INFO, sectionSummary, type Obj } from "@/lib/admin/section-types";
import { deletePage, publishPage, savePageDraft } from "@/lib/actions/pages";
import { slugify } from "@/lib/validation/product";
import { MAX_SECTIONS, pageFormSchema, RESERVED_PAGE_SLUGS, SECTION_TYPES, type PageFormValues, type SectionValue } from "@/lib/validation/page";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AdminPageHeader } from "./page-header";
import { StatusBadge } from "./status-badge";
import { SectionFields } from "./section-fields";
import { Card, ImageField, PrimaryButton, SaveBar, TextArea, TextField, errorsFrom, useAdminAction, type Errors } from "./form-fields";

type SectionType = SectionValue["type"];

function newSectionId() {
  return `s-${crypto.randomUUID().slice(0, 8)}`;
}

/** Edit a page (or the homepage): details, sections and Google fields. */
export function PageEditor({
  id,
  isSystem,
  isHome,
  status: initialStatus,
  path,
  initial,
  choices,
  takenSlugs,
  canDelete,
  hasDraft: initialHasDraft = false,
}: {
  id: string | null;
  isSystem: boolean;
  isHome: boolean;
  status: ContentStatus | null;
  /** Public address, e.g. "/about-us" (null for a new page). */
  path: string | null;
  initial: PageFormValues;
  choices: SectionChoices;
  takenSlugs: { id: string; slug: string }[];
  canDelete: boolean;
  /** There is a saved draft that isn't on the website yet. */
  hasDraft?: boolean;
}) {
  const router = useRouter();
  // The page's id once it exists (a new page gets one on its first save).
  const [savedId, setSavedId] = useState<string | null>(id);
  const isNew = savedId === null;
  const [status, setStatus] = useState<ContentStatus | null>(initialStatus);
  const [hasDraft, setHasDraft] = useState(initialHasDraft);
  // The address of the live page changes when a new web address is published.
  const [livePath, setLivePath] = useState<string | null>(path);
  const [values, setValues] = useState<PageFormValues>(initial);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [errors, setErrors] = useState<Errors>({});
  const [dirty, setDirty] = useState(false);
  const [open, setOpen] = useState<string[]>([]);
  const [rev, setRev] = useState(0);
  const [picking, setPicking] = useState(false);
  const [confirm, setConfirm] = useState<{ kind: "page" } | { kind: "section"; id: string } | null>(null);
  const { result, setResult, busy, pending, run } = useAdminAction();

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (patch: Partial<PageFormValues>) => {
    setValues((v) => ({ ...v, ...patch }));
    setDirty(true);
  };
  const setBlocks = (blocks: SectionValue[], structural = false) => {
    set({ blocks });
    if (structural) setRev((r) => r + 1);
  };
  const toggleOpen = (sid: string) => setOpen((o) => (o.includes(sid) ? o.filter((x) => x !== sid) : [...o, sid]));

  const reserved: readonly string[] = RESERVED_PAGE_SLUGS;
  const slugProblem = isSystem
    ? undefined
    : reserved.includes(values.slug)
      ? "This web address is used by another part of the website"
      : takenSlugs.some((t) => t.slug === values.slug && t.id !== savedId)
        ? "Another page already uses this web address"
        : undefined;

  const validate = (): boolean => {
    const parsed = pageFormSchema.safeParse(values);
    const errs = parsed.success ? {} : errorsFrom(parsed.error.issues);
    if (slugProblem) errs.slug = slugProblem;
    setErrors(errs);
    if (Object.keys(errs).length === 0) return true;
    // Open every section that has a problem, so the red fields are visible.
    const bad = values.blocks.filter((_, i) => Object.keys(errs).some((k) => k === `blocks.${i}` || k.startsWith(`blocks.${i}.`))).map((b) => b.id);
    setOpen((o) => [...new Set([...o, ...bad])]);
    setResult({ ok: false, message: "Please fix the highlighted fields." });
    return false;
  };

  const submit = (mode: "draft" | "publish") => {
    if (!validate()) return;
    run(mode, () => (mode === "draft" ? savePageDraft({ id: savedId, values }) : publishPage({ id: savedId, values })), (r) => {
      if (!r.ok && r.fieldErrors) setErrors(r.fieldErrors);
      // A new page exists from now on (even if publishing failed): later saves update it.
      if (r.id && savedId === null) {
        setSavedId(r.id);
        setStatus("draft");
        window.history.replaceState(null, "", `/admin/pages/${r.id}`);
      }
      if (r.ok) {
        setDirty(false);
        if (mode === "publish") {
          setStatus("published");
          setHasDraft(false);
          if (!isHome) setLivePath(isSystem ? livePath : `/${values.slug}`);
        } else {
          setHasDraft(true);
        }
      }
    });
  };

  const addSection = (type: SectionType) => {
    const sid = newSectionId();
    setBlocks([...values.blocks, { id: sid, type, visible: true, props: SECTION_TYPE_INFO[type].create() }], true);
    setOpen((o) => [...o, sid]);
    setPicking(false);
    requestAnimationFrame(() => document.getElementById(`section-${sid}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const moveSection = (i: number, by: -1 | 1) => {
    const next = [...values.blocks];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    setBlocks(next, true);
    setErrors({}); // error positions refer to the old order
  };

  const sectionToRemove = confirm?.kind === "section" ? values.blocks.find((b) => b.id === confirm.id) : undefined;
  const removeSection = () => {
    if (!sectionToRemove) return;
    setBlocks(values.blocks.filter((b) => b.id !== sectionToRemove.id), true);
    setErrors({});
    setConfirm(null);
  };

  const removePage = () =>
    run("delete", () => deletePage(savedId), (r) => {
      setConfirm(null);
      if (r.ok) router.push("/admin/pages");
    });

  const iconBtn = "rounded-full px-2.5 py-1 text-sm font-bold hover:bg-primary-soft disabled:opacity-30";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={isHome ? "Homepage" : isNew ? "Add page" : values.title || "Untitled page"}
        description={
          isHome
            ? "The sections of your homepage, from top to bottom. Changes go live when you press Publish."
            : "Build the page from sections. Changes go live when you press Publish."
        }
        back={isHome ? undefined : { href: "/admin/pages", label: "All pages" }}
      />
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {status && <StatusBadge status={status} />}
        {livePath && status === "published" && (
          <Link href={livePath} target="_blank" className="font-bold text-primary hover:underline">
            View live page ↗
          </Link>
        )}
        {hasDraft && (
          <span className="rounded-[var(--radius-control)] bg-secondary-soft px-2 py-1 text-foreground">
            Saved changes that are <strong>not on the website yet</strong>: press <strong>Publish</strong> to show them.
          </span>
        )}
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit("draft");
        }}
        className="space-y-6"
      >
        {!isHome && (
          <Card title="Page details">
            <TextField
              label="Page title"
              required
              value={values.title}
              maxLength={120}
              error={errors.title}
              hint="Shown in the browser tab and in Google (unless you fill in a Google title below)."
              onChange={(title) => set({ title, ...(slugTouched || isSystem ? {} : { slug: slugify(title) }) })}
            />
            {isSystem ? (
              <div>
                <p className="text-sm font-bold text-foreground">Web address</p>
                <p className="mt-1 text-sm text-muted">
                  {path} <span className="text-xs">(built-in page: the address cannot be changed)</span>
                </p>
              </div>
            ) : (
              <TextField
                label="Web address"
                required
                prefix="/"
                value={values.slug}
                error={errors.slug ?? slugProblem}
                hint={!isNew && initial.slug !== values.slug ? "Links to the old address will be sent here automatically." : undefined}
                onChange={(slug) => {
                  setSlugTouched(true);
                  set({ slug: slug.toLowerCase().replace(/[^a-z0-9-]/g, "-") });
                }}
              />
            )}
          </Card>
        )}

        <section aria-labelledby="sections-title" className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="sections-title" className="font-heading text-lg font-bold text-foreground">
                Sections
              </h2>
              <p className="text-xs text-muted">Shown on the page from top to bottom. Hidden sections are kept but not shown to visitors.</p>
            </div>
          </div>
          {errors.blocks && <p className="text-sm font-bold text-red-700">{errors.blocks}</p>}

          {values.blocks.length === 0 && (
            <p className="rounded-[var(--radius-card)] border border-dashed border-line bg-background px-4 py-8 text-center text-sm text-muted">
              This page has no sections yet. Add the first one below.
            </p>
          )}

          <ol className="space-y-3">
            {values.blocks.map((block, i) => {
              const info = SECTION_TYPE_INFO[block.type];
              const summary = sectionSummary(block.type, block.props);
              const isOpen = open.includes(block.id);
              const prefix = `blocks.${i}`;
              const errorCount = Object.keys(errors).filter((k) => k === prefix || k.startsWith(`${prefix}.`)).length;
              const sectionError = errors[`${prefix}.props`];
              const name = `Section ${i + 1} (${info.label})`;
              return (
                <li
                  key={block.id}
                  id={`section-${block.id}`}
                  className={`scroll-mt-24 rounded-[var(--radius-card)] border bg-background shadow-sm shadow-black/5 ${
                    errorCount ? "border-red-300" : "border-line"
                  } ${block.visible ? "" : "opacity-75"}`}
                >
                  <div className="flex flex-wrap items-center gap-2 px-4 py-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">{i + 1}</span>
                    <button
                      type="button"
                      onClick={() => toggleOpen(block.id)}
                      aria-expanded={isOpen}
                      aria-controls={`section-body-${block.id}`}
                      className="min-w-40 flex-1 text-left"
                    >
                      <span className="block font-bold text-foreground">
                        {info.label}
                        {!block.visible && <span className="ml-2 rounded-full bg-surface px-2 py-0.5 text-xs font-bold text-muted">Hidden</span>}
                        {errorCount > 0 && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700">Needs attention</span>}
                      </span>
                      {summary && <span className="block truncate text-sm text-muted">{summary}</span>}
                    </button>
                    <div className="flex flex-wrap items-center gap-0.5">
                      <button type="button" className={`${iconBtn} text-primary`} disabled={i === 0} onClick={() => moveSection(i, -1)} aria-label={`Move ${name} up`} title="Move up">
                        ↑
                      </button>
                      <button
                        type="button"
                        className={`${iconBtn} text-primary`}
                        disabled={i === values.blocks.length - 1}
                        onClick={() => moveSection(i, 1)}
                        aria-label={`Move ${name} down`}
                        title="Move down"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className={`${iconBtn} text-primary`}
                        onClick={() => setBlocks(values.blocks.map((b) => (b.id === block.id ? { ...b, visible: !b.visible } : b)))}
                      >
                        {block.visible ? "Hide" : "Show"}
                        <span className="sr-only"> {name}</span>
                      </button>
                      <button type="button" className={`${iconBtn} text-primary`} onClick={() => toggleOpen(block.id)}>
                        {isOpen ? "Close" : "Edit"}
                        <span className="sr-only"> {name}</span>
                      </button>
                      <button type="button" className={`${iconBtn} text-red-700 hover:bg-red-50`} onClick={() => setConfirm({ kind: "section", id: block.id })}>
                        Remove<span className="sr-only"> {name}</span>
                      </button>
                    </div>
                  </div>
                  {isOpen && (
                    <div id={`section-body-${block.id}`} className="border-t border-line px-4 py-5">
                      <p className="mb-4 text-xs text-muted">{info.description}</p>
                      {sectionError && <p className="mb-4 text-sm font-bold text-red-700">{sectionError}</p>}
                      <SectionFields
                        fields={info.fields}
                        value={block.props}
                        onChange={(props: Obj) => setBlocks(values.blocks.map((b) => (b.id === block.id ? { ...b, props } : b)))}
                        path={`${prefix}.props`}
                        ctx={{ choices, errors, section: block.props, rev, onStructure: () => setRev((r) => r + 1) }}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>

          {picking ? (
            <div className="rounded-[var(--radius-card)] border border-primary bg-background p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-bold text-foreground">Choose a section type</h3>
                <button type="button" onClick={() => setPicking(false)} className="text-sm font-bold text-primary hover:underline">
                  Cancel
                </button>
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {SECTION_TYPES.map((type) => (
                  <li key={type}>
                    <button
                      type="button"
                      onClick={() => addSection(type)}
                      className="h-full w-full rounded-[var(--radius-control)] border border-line px-3 py-2 text-left hover:border-primary hover:bg-primary-soft"
                    >
                      <span className="block text-sm font-bold text-foreground">{SECTION_TYPE_INFO[type].label}</span>
                      <span className="block text-xs text-muted">{SECTION_TYPE_INFO[type].description}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setPicking(true)}
              disabled={values.blocks.length >= MAX_SECTIONS}
              className="w-full rounded-[var(--radius-card)] border-2 border-dashed border-primary/50 px-4 py-3 text-sm font-bold text-primary hover:bg-primary-soft disabled:opacity-40"
            >
              + Add section
            </button>
          )}
        </section>

        <Card title="Google search & sharing" description="Leave empty to use the page title.">
          <TextField
            label="Google title"
            value={values.seo_title}
            maxLength={120}
            error={errors.seo_title}
            onChange={(seo_title) => set({ seo_title })}
            hint={`${values.seo_title.length}/60 recommended${isHome ? ". The homepage title is used in full (nothing is added to the end)." : ""}`}
          />
          <TextArea
            label="Google description"
            rows={2}
            maxLength={320}
            value={values.seo_description}
            error={errors.seo_description}
            onChange={(seo_description) => set({ seo_description })}
            hint={`${values.seo_description.length}/155 recommended`}
          />
          <ImageField
            label="Sharing picture"
            value={values.og_image_id}
            onChange={(og_image_id) => set({ og_image_id })}
            images={choices.images}
            hint="Shown when the page is shared on WhatsApp, Facebook or LinkedIn. Best size 1200 × 630. Empty = the picture from Site settings."
          />
        </Card>

        <SaveBar result={result} errorCount={Object.keys(errors).length} dirty={dirty}>
          {!isNew && canDelete && !isSystem && (
            <button type="button" onClick={() => setConfirm({ kind: "page" })} disabled={pending} className={buttonClasses("ghost", "md", "text-red-700 hover:bg-red-50")}>
              Delete page
            </button>
          )}
          <button type="submit" disabled={pending} aria-busy={busy === "draft"} className={buttonClasses("outline", "md")}>
            {busy === "draft" ? "Saving…" : "Save draft"}
          </button>
          <PrimaryButton busy={busy === "publish"} busyLabel="Publishing…" disabled={pending} onClick={() => submit("publish")}>
            Publish
          </PrimaryButton>
        </SaveBar>
      </form>

      <ConfirmDialog
        open={confirm?.kind === "section"}
        title={`Remove this ${sectionToRemove ? SECTION_TYPE_INFO[sectionToRemove.type].label.toLowerCase() : ""} section?`}
        confirmLabel="Yes, remove"
        danger
        onConfirm={removeSection}
        onClose={() => setConfirm(null)}
      >
        Everything in this section will be removed from the page when you save. To keep it for later, press Cancel and use Hide instead.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm?.kind === "page"}
        title={`Delete the page "${values.title}"?`}
        confirmLabel="Yes, delete"
        danger
        busy={busy === "delete"}
        onConfirm={removePage}
        onClose={() => setConfirm(null)}
      >
        The page and all its sections will be deleted. Menu links to it stop working, so remove or change them in Menus &amp; footer.
      </ConfirmDialog>
    </div>
  );
}

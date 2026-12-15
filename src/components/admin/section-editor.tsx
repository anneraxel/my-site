"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import { SECTION_TYPE_INFO, sectionSummary, sectionTabs, type FieldDef, type Obj } from "@/lib/admin/section-types";
import type { SectionValue } from "@/lib/validation/page";
import { AdminIcon } from "./admin-icons";
import { adminIconButton, adminPanel } from "./admin-table";
import { OnOffSwitch } from "./on-off-switch";

/**
 * One section's settings on a screen of their own (instead of under its row
 * in the list), split into tabs: "Text & settings" plus one tab for each
 * list such as Pictures, Badges or Reviews. Tabs with nothing to fill in for
 * the chosen layout are left out. Changes are part of the page form: they
 * reach the website when the page is saved / published.
 */
export function SectionEditor({
  block,
  index,
  errors,
  onBack,
  onToggleVisible,
  onRemove,
  renderFields,
}: {
  block: SectionValue;
  index: number;
  errors: Record<string, string>;
  onBack: () => void;
  onToggleVisible: () => void;
  onRemove: () => void;
  /** Draws the given fields of this section. */
  renderFields: (fields: FieldDef[]) => ReactNode;
}) {
  const info = SECTION_TYPE_INFO[block.type];
  const summary = sectionSummary(block.type, block.props);
  const props = block.props as Obj;
  const prefix = `blocks.${index}.props`;
  const sectionError = errors[prefix];

  // Only tabs with at least one field to show for the current settings.
  const tabs = sectionTabs(info.fields).filter((t) => t.fields.some((f) => !f.showIf || f.showIf(props, props)));
  const [tabLabel, setTabLabel] = useState(tabs[0]?.label ?? "");
  const current = tabs.find((t) => t.label === tabLabel) ?? tabs[0];

  const errorCount = (fields: FieldDef[]) =>
    Object.keys(errors).filter((k) => fields.some((f) => k === `${prefix}.${f.key}` || k.startsWith(`${prefix}.${f.key}.`))).length;

  const move = (e: KeyboardEvent, i: number) => {
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const t = tabs[(next + tabs.length) % tabs.length];
    setTabLabel(t.label);
    document.getElementById(`section-tab-${tabs.indexOf(t)}`)?.focus();
  };

  return (
    <section aria-labelledby="section-editor-title" className="space-y-3">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline">
        <AdminIcon name="chevronDown" size={16} className="rotate-90" />
        All sections
      </button>

      <div className={`${adminPanel} overflow-hidden`}>
        <div className="admin-table-head flex flex-wrap items-center gap-3 px-4 py-3">
          <div className="min-w-40 flex-1">
            <h2 id="section-editor-title" className="font-heading text-lg font-bold">
              Section {index + 1}: {info.label}
            </h2>
            {summary && <p className="truncate text-xs opacity-90">{summary}</p>}
          </div>
          <span className="text-sm font-semibold">On website</span>
          <OnOffSwitch
            on={block.visible}
            label="Show this section on the page"
            onToggle={onToggleVisible}
            onTitle="Shown on the page (after you publish)"
            offTitle="Hidden from visitors (after you publish); its settings are kept"
          />
          <button type="button" onClick={onRemove} className={`${adminIconButton} bg-background hover:border-red-600 hover:text-red-600`} title="Remove section">
            <AdminIcon name="trash" size={16} />
            <span className="sr-only">Remove this section</span>
          </button>
        </div>

        <div className="px-4 pt-4">
          <p className="text-xs text-muted">{info.description}</p>
          {sectionError && <p className="mt-2 text-sm font-bold text-red-700">{sectionError}</p>}
        </div>

        {tabs.length > 1 && (
          <div role="tablist" aria-label="Section settings" className="mt-4 flex overflow-x-auto border-b border-line px-4">
            {tabs.map((t, i) => {
              const active = t === current;
              const count = errorCount(t.fields);
              return (
                <button
                  key={t.label}
                  id={`section-tab-${i}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls="section-tab-panel"
                  tabIndex={active ? 0 : -1}
                  onClick={() => setTabLabel(t.label)}
                  onKeyDown={(e) => move(e, i)}
                  className={`relative -mb-px -ml-px shrink-0 border px-4 py-2 text-sm first:ml-0 ${
                    active
                      ? "border-line border-b-background bg-background font-bold text-primary shadow-[inset_0_2px_0_var(--color-primary)]"
                      : "border-line bg-surface text-muted hover:bg-background hover:text-primary"
                  }`}
                >
                  {t.label}
                  {count > 0 && (
                    <span className="ml-2 inline-flex min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] leading-[18px] font-bold text-white">
                      {count}
                      <span className="sr-only"> {count === 1 ? "problem" : "problems"}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div
          id="section-tab-panel"
          role={tabs.length > 1 ? "tabpanel" : undefined}
          aria-labelledby={tabs.length > 1 ? `section-tab-${tabs.indexOf(current)}` : undefined}
          className="px-4 py-5"
        >
          {current ? renderFields(current.fields) : <p className="text-sm text-muted">This section has no settings.</p>}
        </div>
      </div>
    </section>
  );
}

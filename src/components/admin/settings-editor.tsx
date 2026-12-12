"use client";

import { useEffect, useState } from "react";
import type { ImageData } from "@/lib/data/media";
import { publishSettings, saveSettingsDraft } from "@/lib/actions/settings";
import { FONT_CHOICES, FONT_STACKS, type FontChoice } from "@/lib/brand/fonts";
import { siteSettingsFormSchema, type SiteSettingsFormValues } from "@/lib/validation/settings";
import { buttonClasses } from "@/components/ui/button";
import { AdminPageHeader } from "./page-header";
import { Card, CheckboxField, ImageField, PrimaryButton, SaveBar, SelectField, TextArea, TextField, errorsFrom, useAdminAction, type Errors } from "./form-fields";

type V = SiteSettingsFormValues;
type Group = "colors" | "fonts" | "contact" | "social" | "seo" | "product_page" | "tax";

const COLOR_FIELDS: { key: keyof V["colors"]; label: string; hint: string }[] = [
  { key: "primary", label: "Main colour", hint: "Buttons, links, header bar, footer." },
  { key: "secondary", label: "Second colour", hint: "Highlights such as the enquiry counter and icon circles." },
  { key: "accent", label: "Accent colour", hint: "Underlines and small details." },
  { key: "background", label: "Background", hint: "Page background behind the content." },
  { key: "text", label: "Text colour", hint: "Main text." },
];

const SOCIAL_FIELDS: { key: keyof V["social"]; label: string }[] = [
  { key: "facebook", label: "Facebook" },
  { key: "instagram", label: "Instagram" },
  { key: "tiktok", label: "TikTok" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "youtube", label: "YouTube" },
];

/** The site settings form: name, logo, colours, fonts, contact, social, Google, product page notes, tax. */
export function SettingsEditor({ initial, images }: { initial: V; images: ImageData[] }) {
  const [values, setValues] = useState<V>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [dirty, setDirty] = useState(false);
  // Kept as typed, so "9." can be typed on the way to "9.5".
  const [rateText, setRateText] = useState(String(initial.tax.rate));
  const { result, setResult, busy, pending, run } = useAdminAction();

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (patch: Partial<V>) => {
    setValues((v) => ({ ...v, ...patch }));
    setDirty(true);
  };
  const setIn = <G extends Group>(group: G, key: keyof V[G], value: unknown) => {
    setValues((v) => ({ ...v, [group]: { ...(v[group] as object), [key]: value } }));
    setDirty(true);
  };

  const submit = (mode: "draft" | "publish") => {
    const parsed = siteSettingsFormSchema.safeParse(values);
    const errs = parsed.success ? {} : errorsFrom(parsed.error.issues);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setResult({ ok: false, message: "Please fix the highlighted fields." });
      return;
    }
    run(mode, () => (mode === "draft" ? saveSettingsDraft(values) : publishSettings(values)), (r) => {
      if (!r.ok && r.fieldErrors) setErrors(r.fieldErrors);
      if (r.ok) setDirty(false);
    });
  };

  const { colors, fonts, contact, social, seo, product_page, tax } = values;
  const fontOptions = FONT_CHOICES.map((f) => ({ value: f, label: f }));
  const exampleTitle = seo.title_template.replace("%s", "About Us");

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <AdminPageHeader title="Site settings" description="Your business details and the look of the whole website. Changes go live when you press Publish." />
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit("draft");
        }}
        className="space-y-6"
      >
        <Card title="Business">
          <TextField label="Business name" required value={values.site_name} onChange={(site_name) => set({ site_name })} maxLength={80} error={errors.site_name} />
          <TextField
            label="Tagline"
            value={values.tagline}
            onChange={(tagline) => set({ tagline })}
            maxLength={160}
            error={errors.tagline}
            hint="Short sentence shown under the logo in the footer."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <ImageField
              label="Logo"
              value={values.logo_media_id}
              onChange={(logo_media_id) => set({ logo_media_id })}
              images={images}
              hint="Shown in the header and footer. An SVG or a wide PNG works best."
            />
            <ImageField
              label="Browser tab icon (favicon)"
              value={values.favicon_media_id}
              onChange={(favicon_media_id) => set({ favicon_media_id })}
              images={images}
              hint="A small square picture, at least 512 × 512."
            />
          </div>
        </Card>

        <Card title="Colours" description="Used across the whole website. Keep enough contrast so text stays easy to read.">
          <div className="grid gap-5 sm:grid-cols-2">
            {COLOR_FIELDS.map((c) => (
              <div key={c.key} className="flex items-start gap-3">
                <TextField label={c.label} type="color" value={/^#[0-9a-fA-F]{6}$/.test(colors[c.key]) ? colors[c.key] : "#000000"} onChange={(v) => setIn("colors", c.key, v.toUpperCase())} />
                <div className="min-w-0 flex-1">
                  <TextField
                    label={`${c.label} code`}
                    value={colors[c.key]}
                    onChange={(v) => setIn("colors", c.key, v.trim())}
                    maxLength={7}
                    placeholder="#00417B"
                    error={errors[`colors.${c.key}`]}
                    hint={c.hint}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-[var(--radius-control)] border border-line p-4" style={{ background: colors.background, color: colors.text }}>
            <p className="text-xs font-bold uppercase tracking-wide" style={{ color: colors.primary }}>
              Preview
            </p>
            <p className="mt-1 text-sm">Body text looks like this.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full px-4 py-2 text-sm font-bold text-white" style={{ background: colors.primary }}>
                Main button
              </span>
              <span className="rounded-full px-4 py-2 text-sm font-bold" style={{ background: colors.secondary, color: "#000" }}>
                Highlight
              </span>
              <span className="self-center text-sm font-bold underline decoration-2 underline-offset-4" style={{ textDecorationColor: colors.accent }}>
                Accent underline
              </span>
            </div>
          </div>
        </Card>

        <Card title="Fonts">
          <div className="grid gap-4 sm:grid-cols-2">
            {(["heading", "body"] as const).map((k) => (
              <div key={k}>
                <SelectField
                  label={k === "heading" ? "Headings" : "Text"}
                  value={fonts[k]}
                  onChange={(v) => setIn("fonts", k, v as FontChoice)}
                  options={fontOptions}
                />
                <p className="mt-2 text-lg text-foreground" style={{ fontFamily: FONT_STACKS[fonts[k] as FontChoice], fontWeight: k === "heading" ? 700 : 400 }}>
                  Custom merch for your brand
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Contact details" description="Shown in the footer, on the Contact page and in Google search results.">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Email" type="email" value={contact.email} onChange={(v) => setIn("contact", "email", v)} maxLength={254} error={errors["contact.email"]} />
            <TextField label="Phone" type="tel" value={contact.phone} onChange={(v) => setIn("contact", "phone", v)} maxLength={40} error={errors["contact.phone"]} />
            <TextField
              label="WhatsApp number"
              type="tel"
              value={contact.whatsapp}
              onChange={(v) => setIn("contact", "whatsapp", v)}
              maxLength={40}
              error={errors["contact.whatsapp"]}
              hint="Leave empty to hide the WhatsApp buttons."
            />
            <TextField
              label="Google Maps link"
              value={contact.map_url}
              onChange={(v) => setIn("contact", "map_url", v)}
              maxLength={500}
              error={errors["contact.map_url"]}
              hint="Copy the link from Google Maps → Share."
            />
          </div>
          <TextArea label="Address" rows={2} value={contact.address} onChange={(v) => setIn("contact", "address", v)} maxLength={500} error={errors["contact.address"]} />
          <TextField
            label="Note next to the address (optional)"
            value={contact.address_note}
            onChange={(v) => setIn("contact", "address_note", v)}
            maxLength={60}
            placeholder="e.g. By appointment only"
            error={errors["contact.address_note"]}
            hint="Shown as a small label beside the address in the Contact pop-up."
          />
          <TextArea
            label="Opening hours"
            rows={3}
            value={contact.hours}
            onChange={(v) => setIn("contact", "hours", v)}
            maxLength={200}
            error={errors["contact.hours"]}
            hint="One line per day or group of days, e.g. Mon – Fri: 9am – 6pm"
          />
        </Card>

        <Card title="Social media" description="Full links to your pages. Empty ones are not shown.">
          <div className="grid gap-4 sm:grid-cols-2">
            {SOCIAL_FIELDS.map((s) => (
              <TextField key={s.key} label={s.label} value={social[s.key]} onChange={(v) => setIn("social", s.key, v)} maxLength={500} placeholder="https://" error={errors[`social.${s.key}`]} />
            ))}
          </div>
        </Card>

        <Card title="Google search & sharing">
          <TextField
            label="Title pattern"
            value={seo.title_template}
            onChange={(v) => setIn("seo", "title_template", v)}
            maxLength={120}
            error={errors["seo.title_template"]}
            hint={`%s is replaced by the page title. Example: ${exampleTitle}`}
          />
          <TextArea
            label="Default Google description"
            rows={2}
            value={seo.default_description}
            onChange={(v) => setIn("seo", "default_description", v)}
            maxLength={320}
            error={errors["seo.default_description"]}
            hint={`Used when a page has no description of its own. ${seo.default_description.length}/155 recommended.`}
          />
          <ImageField
            label="Default sharing picture"
            value={seo.og_image_media_id}
            onChange={(v) => setIn("seo", "og_image_media_id", v)}
            images={images}
            hint="Shown when a link is shared on WhatsApp, Facebook or LinkedIn. Best size 1200 × 630."
          />
        </Card>

        <Card title="Product pages" description="Short notes shown on every product page.">
          <TextArea label="Under the pictures" rows={3} value={product_page.image_note} onChange={(v) => setIn("product_page", "image_note", v)} maxLength={600} error={errors["product_page.image_note"]} />
          <TextArea label="Under the description" rows={3} value={product_page.info_note} onChange={(v) => setIn("product_page", "info_note", v)} maxLength={600} error={errors["product_page.info_note"]} />
          <TextArea
            label="Delivery (green box in the price quote)"
            rows={2}
            value={product_page.delivery_note}
            onChange={(v) => setIn("product_page", "delivery_note", v)}
            maxLength={300}
            error={errors["product_page.delivery_note"]}
          />
          <TextArea
            label="Lead time (yellow box in the price quote)"
            rows={3}
            value={product_page.lead_time_note}
            onChange={(v) => setIn("product_page", "lead_time_note", v)}
            maxLength={600}
            error={errors["product_page.lead_time_note"]}
          />
        </Card>

        <Card title="Prices & tax">
          <CheckboxField
            label="Add tax to price quotes"
            checked={tax.enabled}
            onChange={(v) => setIn("tax", "enabled", v)}
            hint="Only if the business is registered for GST. Prices you enter in products are before tax."
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField label="Tax name" value={tax.label} onChange={(v) => setIn("tax", "label", v)} maxLength={20} error={errors["tax.label"]} />
            <TextField
              label="Tax rate (%)"
              inputMode="decimal"
              value={rateText}
              onChange={(v) => {
                setRateText(v);
                setIn("tax", "rate", v.trim() === "" ? Number.NaN : Number(v));
              }}
              error={errors["tax.rate"]}
            />
            <TextField label="Currency" value={values.currency} onChange={(v) => set({ currency: v.toUpperCase() })} maxLength={3} error={errors.currency} hint="3-letter code, e.g. SGD" />
          </div>
        </Card>

        <SaveBar result={result} errorCount={Object.keys(errors).length} dirty={dirty}>
          <button type="submit" disabled={pending} aria-busy={busy === "draft"} className={buttonClasses("outline", "md")}>
            {busy === "draft" ? "Saving…" : "Save draft"}
          </button>
          <PrimaryButton busy={busy === "publish"} busyLabel="Publishing…" disabled={pending} onClick={() => submit("publish")}>
            Publish
          </PrimaryButton>
        </SaveBar>
      </form>
    </div>
  );
}

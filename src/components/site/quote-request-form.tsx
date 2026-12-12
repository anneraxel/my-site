"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { sendQuoteRequest, type QuoteResult } from "@/lib/actions/quote";
import type { QuoteFieldErrors } from "@/lib/validation/quote";
import { Button } from "@/components/ui/button";

const inputClass =
  "mt-1.5 w-full rounded-[var(--radius-control)] border border-line bg-background px-3 py-2.5 text-base focus:border-primary focus:outline-none aria-[invalid=true]:border-red-600";

type Field = keyof QuoteFieldErrors;

/** "Get a quote" form used by the enquiry_form section. */
export function QuoteRequestForm({
  submitLabel,
  askCompany,
  askQuantity,
}: {
  submitLabel: string;
  askCompany: boolean;
  askQuantity: boolean;
}) {
  const [result, setResult] = useState<QuoteResult | null>(null);
  const [sending, startSending] = useTransition();
  const errors: QuoteFieldErrors = (result && !result.ok && result.fieldErrors) || {};

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? "");
    startSending(async () => {
      const res = await sendQuoteRequest({
        name: value("name"),
        email: value("email"),
        phone: value("phone"),
        company: value("company"),
        quantity: value("quantity"),
        message: value("message"),
        website: value("website"),
        source_path: window.location.pathname,
      });
      setResult(res);
      if (res.ok) form.reset();
    });
  }

  const field = (name: Field, label: string, required: boolean, input: ReactNode) => (
    <div>
      <label htmlFor={`quote-${name}`} className="block text-sm font-bold text-foreground">
        {label} {required ? <span className="text-red-600">*</span> : <span className="font-normal text-muted">(optional)</span>}
      </label>
      {input}
      {errors[name] && (
        <p id={`quote-${name}-error`} className="mt-1 text-sm text-red-700">
          {errors[name]}
        </p>
      )}
    </div>
  );
  const a11y = (name: Field, required = true) => ({
    id: `quote-${name}`,
    name,
    required,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `quote-${name}-error` : undefined,
  });

  if (result?.ok) {
    return (
      <p role="status" className="rounded-[var(--radius-control)] bg-primary-soft px-4 py-3 text-foreground">
        Thank you! Your enquiry has been sent (reference <strong>{result.reference}</strong>). We will reply with a quote soon.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="relative grid gap-4 sm:grid-cols-2">
      {field("name", "Your Name", true, <input {...a11y("name")} type="text" autoComplete="name" maxLength={120} className={inputClass} />)}
      {field("email", "Your Email", true, <input {...a11y("email")} type="email" autoComplete="email" maxLength={254} className={inputClass} />)}
      {field("phone", "Your Contact No.", true, <input {...a11y("phone")} type="tel" autoComplete="tel" maxLength={40} className={inputClass} />)}
      {askCompany &&
        field("company", "Company", false, <input {...a11y("company", false)} type="text" autoComplete="organization" maxLength={160} className={inputClass} />)}
      {askQuantity &&
        field("quantity", "Quantity", false, <input {...a11y("quantity", false)} type="text" inputMode="numeric" maxLength={20} placeholder="e.g. 100" className={inputClass} />)}
      <div className="sm:col-span-2">
        {field(
          "message",
          "What would you like made?",
          true,
          <textarea {...a11y("message")} rows={5} maxLength={4800} placeholder="Item, colours, logo size, when you need it…" className={inputClass} />,
        )}
      </div>

      {/* Spam trap: hidden from people, often filled in by robots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="quote-website">Leave this empty</label>
        <input id="quote-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div role="status" aria-live="polite" className="sm:col-span-2 empty:hidden">
        {result && !result.ok && (
          <p
            className={`rounded-[var(--radius-control)] px-4 py-3 text-sm ${
              result.notConnected ? "border border-amber-200 bg-amber-50 text-amber-950" : "bg-red-50 text-red-700"
            }`}
          >
            {result.error}
          </p>
        )}
      </div>

      <div className="sm:col-span-2">
        <Button type="submit" size="lg" disabled={sending} className="w-full sm:w-auto">
          {sending ? "Sending…" : submitLabel || "Send Enquiry"}
        </Button>
      </div>
    </form>
  );
}

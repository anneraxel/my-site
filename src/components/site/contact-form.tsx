"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { sendContactMessage, type ContactResult } from "@/lib/actions/contact";
import type { ContactFieldErrors } from "@/lib/validation/contact";
import { Button } from "@/components/ui/button";

const inputClass =
  "mt-1.5 w-full rounded-[var(--radius-control)] border border-line bg-background px-3 py-2.5 text-base focus:border-primary focus:outline-none aria-[invalid=true]:border-red-600";

/** "Send us a message" form on the contact page. */
export function ContactForm() {
  const [result, setResult] = useState<ContactResult | null>(null);
  const [sending, startSending] = useTransition();
  const errors: ContactFieldErrors = (result && !result.ok && result.fieldErrors) || {};

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? "");
    startSending(async () => {
      const res = await sendContactMessage({
        name: value("name"),
        email: value("email"),
        phone: value("phone"),
        subject: value("subject"),
        message: value("message"),
        website: value("website"),
      });
      setResult(res);
      if (res.ok) form.reset();
    });
  }

  const field = (name: keyof ContactFieldErrors, label: string, input: ReactNode) => (
    <div>
      <label htmlFor={`contact-${name}`} className="block text-sm font-bold text-foreground">
        {label} <span className="text-red-600">*</span>
      </label>
      {input}
      {errors[name] && (
        <p id={`contact-${name}-error`} className="mt-1 text-sm text-red-700">
          {errors[name]}
        </p>
      )}
    </div>
  );
  const a11y = (name: keyof ContactFieldErrors) => ({
    id: `contact-${name}`,
    name,
    required: true,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `contact-${name}-error` : undefined,
  });

  if (result?.ok) {
    return (
      <p role="status" className="rounded-[var(--radius-control)] bg-primary-soft px-4 py-3 text-foreground">
        Thank you! Your message has been sent (reference <strong>{result.reference}</strong>). We will reply by email soon.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="relative space-y-4">
      {field("name", "Your Name", <input {...a11y("name")} type="text" autoComplete="name" maxLength={120} placeholder="Name" className={inputClass} />)}
      {field("email", "Your Email", <input {...a11y("email")} type="email" autoComplete="email" maxLength={254} placeholder="Email address" className={inputClass} />)}
      {field("phone", "Your Contact No.", <input {...a11y("phone")} type="tel" autoComplete="tel" maxLength={40} placeholder="Number" className={inputClass} />)}
      {field("subject", "Subject", <input {...a11y("subject")} type="text" maxLength={150} placeholder="Subject" className={inputClass} />)}
      {field("message", "Your Message", <textarea {...a11y("message")} rows={5} maxLength={4800} placeholder="Your message" className={inputClass} />)}

      {/* Spam trap: hidden from people, often filled in by robots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="contact-website">Leave this empty</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div role="status" aria-live="polite">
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

      <Button type="submit" size="lg" disabled={sending} className="w-full sm:w-auto">
        {sending ? "Sending…" : "Send Message"}
      </Button>
    </form>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import { getEnquiryLines, submitEnquiry, type SubmitEnquiryResult } from "@/lib/actions/enquiry";
import { enquiryCart, useEnquiryCart } from "@/lib/enquiry/cart-store";
import type { EnquiryLine } from "@/lib/enquiry/lines";
import { formatPrice } from "@/lib/format";
import type { TaxSettings } from "@/lib/pricing";
import type { EnquiryFieldErrors } from "@/lib/validation/enquiry";
import { Button, ButtonLink } from "@/components/ui/button";

interface Props {
  currency: string;
  tax: TaxSettings;
  deliveryNote: string;
  leadTimeNote: string;
}

const subscribeNothing = () => () => {};

/**
 * The visitor's enquiry list: one row per product with the chosen logo option
 * and prices (recalculated on the server), a remove button, and the
 * "Submit details" form.
 */
export function EnquiryCart({ currency, tax, deliveryNote, leadTimeNote }: Props) {
  const items = useEnquiryCart();
  // false during the first (server) render, so we don't flash "empty" before the list is read.
  const ready = useSyncExternalStore(subscribeNothing, () => true, () => false);

  const request = useMemo(
    () =>
      items.map((i) => ({
        product_id: i.product_id,
        quantity: i.quantity,
        option_id: i.option_id,
        custom_request: i.custom_request,
      })),
    [items],
  );
  const requestKey = JSON.stringify(request);

  const [lines, setLines] = useState<{ key: string; lines: EnquiryLine[] } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, startLoading] = useTransition();

  useEffect(() => {
    if (request.length === 0) return;
    startLoading(async () => {
      const result = await getEnquiryLines(request);
      if (result.ok) {
        setLines({ key: requestKey, lines: result.lines });
        setLoadError(null);
      } else {
        setLoadError(result.error);
      }
    });
  }, [request, requestKey]);

  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  const money = (n: number) => formatPrice(n, currency);
  const taxSuffix = tax.enabled ? `incl. ${tax.label}` : "";
  const current = lines?.key === requestKey ? lines.lines : null;
  const pricedTotal = current?.reduce((sum, l) => sum + (l.quote?.totalWithTax ?? 0), 0) ?? 0;
  const hasUnpriced = current?.some((l) => !l.quote) ?? false;

  if (!ready) return <ListSkeleton />;

  if (items.length === 0) {
    return (
      <div className="rounded-[var(--radius-card)] border border-line bg-background px-6 py-12 text-center">
        <p className="text-lg font-bold text-foreground">Your enquiry list is empty</p>
        <p className="mt-2 text-muted">Browse our products, choose a quantity and add them here to get a quote.</p>
        <ButtonLink href="/products" className="mt-6">
          Browse products
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {loadError && (
        <p role="alert" className="rounded-[var(--radius-control)] bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </p>
      )}

      <div className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-background">
        {/* Column headings (wide screens only) */}
        <div
          aria-hidden="true"
          className="hidden grid-cols-[11rem_1fr_10rem_9rem] border-b border-line bg-surface text-center text-sm font-bold text-foreground md:grid"
        >
          <span className="p-3">Product Image</span>
          <span className="border-l border-line p-3">Product Name & Customisation</span>
          <span className="border-l border-line p-3">Price/pc ({currency === "SGD" ? "S$" : currency})</span>
          <span className="border-l border-line p-3">Remove Item</span>
        </div>

        <ul className="divide-y divide-line">
          {items.map((item, index) => {
            const line = current?.[index];
            const image = line?.image ?? (item.image ? { src: item.image, alt: "", isSvg: item.image.endsWith(".svg") } : null);
            return (
              <li key={item.product_id} className="grid grid-cols-[5.5rem_1fr] gap-x-4 gap-y-3 p-4 md:grid-cols-[11rem_1fr_10rem_9rem] md:gap-0 md:p-0">
                {/* Picture */}
                <div className="md:p-4">
                  <div className="relative aspect-square overflow-hidden rounded-[var(--radius-control)] bg-surface">
                    {image && (
                      <Image src={image.src} alt="" fill sizes="(min-width: 768px) 144px, 88px" unoptimized={image.isSvg} className="object-contain" />
                    )}
                  </div>
                </div>

                {/* Name and customisation */}
                <div className="min-w-0 text-sm text-foreground md:border-l md:border-line md:p-4">
                  {line?.href ? (
                    <Link href={line.href} className="font-bold text-primary hover:underline">
                      {line.name}
                    </Link>
                  ) : (
                    <p className="font-bold text-foreground">{line?.name ?? item.name}</p>
                  )}
                  {!line ? (
                    <div className="mt-3 space-y-2" aria-busy="true">
                      <div className="h-3 w-2/3 animate-pulse rounded bg-line" />
                      <div className="h-3 w-1/2 animate-pulse rounded bg-line" />
                    </div>
                  ) : line.status === "unavailable" ? (
                    <p className="mt-2 text-muted">Please remove it from your list.</p>
                  ) : (
                    <LineDetails
                      line={line}
                      tax={tax}
                      money={money}
                      deliveryNote={deliveryNote}
                      leadTimeNote={leadTimeNote}
                    />
                  )}
                </div>

                {/* Price per piece */}
                <div className="col-start-2 md:col-start-auto md:border-l md:border-line md:p-4 md:text-center">
                  {line?.quote ? (
                    <p>
                      <span className="text-2xl font-bold text-primary">{money(line.quote.unitWithTax)}</span>{" "}
                      {taxSuffix && <span className="text-xs text-muted">({taxSuffix})</span>}
                    </p>
                  ) : line ? (
                    <p className="font-bold text-primary">Quote</p>
                  ) : null}
                </div>

                {/* Remove, with a confirmation step */}
                <div className="col-start-2 md:col-start-auto md:border-l md:border-line md:p-4 md:text-center">
                  {confirmRemove === item.product_id ? (
                    <div className="flex flex-wrap items-center gap-2 md:flex-col">
                      <span className="text-sm text-foreground">Remove this item?</span>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="!bg-red-600 !text-white hover:!bg-red-700"
                          onClick={() => {
                            enquiryCart.remove(item.product_id);
                            setConfirmRemove(null);
                          }}
                        >
                          Yes, remove
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setConfirmRemove(null)}>
                          Keep
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="!border-red-600 !text-red-600 hover:!bg-red-50"
                      onClick={() => setConfirmRemove(item.product_id)}
                      aria-label={`Remove ${item.name}`}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-foreground">
          {current && pricedTotal > 0 && (
            <p>
              Estimated total{hasUnpriced ? " (priced items)" : ""}:{" "}
              <strong className="text-lg text-primary">{money(pricedTotal)}</strong> {taxSuffix && `(${taxSuffix})`}
            </p>
          )}
          {current && hasUnpriced && <p className="text-muted">Items marked “Quote” will be priced by our team.</p>}
          {loading && !current && <p className="text-muted">Updating prices…</p>}
        </div>
        {!showForm && (
          <Button
            size="lg"
            onClick={() => {
              setShowForm(true);
              requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
            }}
          >
            Proceed To Submit Details
          </Button>
        )}
      </div>

      {showForm && (
        <div ref={formRef} className="scroll-mt-28">
          <EnquiryForm items={request} />
        </div>
      )}
    </div>
  );
}

function LineDetails({
  line,
  tax,
  money,
  deliveryNote,
  leadTimeNote,
}: {
  line: EnquiryLine;
  tax: TaxSettings;
  money: (n: number) => string;
  deliveryNote: string;
  leadTimeNote: string;
}) {
  const q = line.quote;
  const leadTime = line.lead_time ? `${line.lead_time}${leadTimeNote ? "*" : ""}` : null;
  return (
    <div className="mt-2">
      <dl className="space-y-1">
        <Detail term="Quantity">{line.quantity.toLocaleString("en-SG")} pieces</Detail>
        {line.custom_request ? (
          <Detail term="Customisation">{line.custom_request}</Detail>
        ) : (
          <Detail term="Logo Options">{line.option?.name ?? "To be discussed"}</Detail>
        )}
        {leadTime && <Detail term="Lead Time">{leadTime}</Detail>}
        {q && tax.enabled && (
          <>
            <Detail term={`Price Before ${tax.label}`}>{money(q.unitBeforeTax)}/pc</Detail>
            <Detail term={`Price Inclusive ${tax.label} (${tax.rate}%)`}>{money(q.unitWithTax)}/pc</Detail>
            <Detail term={`Total Price (${q.quantity.toLocaleString("en-SG")} pieces)`}>
              {money(q.totalBeforeTax)} + {money(q.totalTax)} ({tax.rate}% {tax.label}) = <strong>{money(q.totalWithTax)}</strong>{" "}
              (incl. {tax.label})
            </Detail>
          </>
        )}
        {q && !tax.enabled && (
          <Detail term={`Total Price (${q.quantity.toLocaleString("en-SG")} pieces)`}>
            <strong>{money(q.totalWithTax)}</strong>
          </Detail>
        )}
        {!q && <Detail term="Price">We will send you a quote</Detail>}
      </dl>
      {q && deliveryNote && (
        <p className="mt-3 rounded-[var(--radius-control)] border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
          <strong>Delivery: </strong>
          {deliveryNote}
        </p>
      )}
      {leadTime && leadTimeNote && (
        <p className="mt-2 rounded-[var(--radius-control)] border border-amber-200 bg-amber-50 px-3 py-2 text-xs whitespace-pre-line text-amber-950">
          <strong>*</strong>
          {leadTimeNote}
        </p>
      )}
    </div>
  );
}

function Detail({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <dt className="inline font-bold">{term}: </dt>
      <dd className="inline">{children}</dd>
    </div>
  );
}

const inputClass =
  "mt-1.5 w-full rounded-[var(--radius-control)] border border-line bg-background px-3 py-2.5 text-base focus:border-primary focus:outline-none aria-[invalid=true]:border-red-600";

function EnquiryForm({ items }: { items: { product_id: string; quantity: number; option_id: string | null; custom_request: string }[] }) {
  const [result, setResult] = useState<SubmitEnquiryResult | null>(null);
  const [sending, startSending] = useTransition();
  const errors: EnquiryFieldErrors = (result && !result.ok && result.fieldErrors) || {};

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const field = (name: string) => String(form.get(name) ?? "");
    startSending(async () => {
      const res = await submitEnquiry({
        name: field("name"),
        email: field("email"),
        phone: field("phone"),
        company: field("company"),
        deadline: field("deadline"),
        message: field("message"),
        website: field("website"),
        items,
      });
      setResult(res);
      if (res.ok) enquiryCart.clear();
    });
  }

  if (result?.ok) {
    return (
      <div role="status" className="rounded-[var(--radius-card)] border border-line bg-background p-6 text-center">
        <p className="text-lg font-bold text-foreground">Thank you! Your enquiry has been sent.</p>
        <p className="mt-2 text-muted">
          Your reference number is <strong className="text-foreground">{result.reference}</strong>. We will reply by email soon.
        </p>
      </div>
    );
  }

  const field = (name: keyof EnquiryFieldErrors, label: string, input: ReactNode, hint?: string) => (
    <div>
      <label htmlFor={`enq-${name}`} className="block text-sm font-bold text-foreground">
        {label}
      </label>
      {input}
      {hint && !errors[name] && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {errors[name] && (
        <p id={`enq-${name}-error`} className="mt-1 text-sm text-red-700">
          {errors[name]}
        </p>
      )}
    </div>
  );
  const a11y = (name: keyof EnquiryFieldErrors) => ({
    id: `enq-${name}`,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `enq-${name}-error` : undefined,
  });

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="relative rounded-[var(--radius-card)] border border-line bg-background p-5 sm:p-6"
      aria-labelledby="enquiry-form-title"
    >
      <h2 id="enquiry-form-title" className="font-heading text-xl font-bold text-foreground">
        Your details
      </h2>
      <p className="mt-1 text-sm text-muted">Tell us how to reach you and we will reply with your quote.</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {field("name", "Name *", <input {...a11y("name")} type="text" autoComplete="name" maxLength={120} required className={inputClass} />)}
        {field("email", "Email *", <input {...a11y("email")} type="email" autoComplete="email" maxLength={254} required className={inputClass} />)}
        {field("phone", "Phone", <input {...a11y("phone")} type="tel" autoComplete="tel" maxLength={40} className={inputClass} />)}
        {field("company", "Company", <input {...a11y("company")} type="text" autoComplete="organization" maxLength={160} className={inputClass} />)}
        {field("deadline", "When do you need it?", <input {...a11y("deadline")} type="date" className={inputClass} />, "Optional")}
        <div className="sm:col-span-2">
          {field(
            "message",
            "Message",
            <textarea {...a11y("message")} rows={4} maxLength={5000} className={inputClass} placeholder="Colours, sizes, logo placement, delivery address area…" />,
            "Optional",
          )}
        </div>
      </div>

      {/* Spam trap: hidden from people, often filled in by robots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="enq-website">Leave this empty</label>
        <input id="enq-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div role="status" aria-live="polite">
        {result && !result.ok && (
          <p
            className={`mt-5 rounded-[var(--radius-control)] px-4 py-3 text-sm ${
              result.notConnected ? "border border-amber-200 bg-amber-50 text-amber-950" : "bg-red-50 text-red-700"
            }`}
          >
            {result.error}
          </p>
        )}
      </div>

      <Button type="submit" size="lg" disabled={sending} className="mt-5 w-full sm:w-auto">
        {sending ? "Sending…" : "Send Enquiry"}
      </Button>
    </form>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading your enquiry list">
      <div className="h-12 animate-pulse rounded-[var(--radius-card)] bg-background" />
      <div className="h-48 animate-pulse rounded-[var(--radius-card)] bg-background" />
    </div>
  );
}

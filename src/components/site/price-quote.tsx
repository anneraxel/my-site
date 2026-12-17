"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import type { ImageData } from "@/lib/data/media";
import type { PriceOption } from "@/lib/data/products";
import { enquiryCart } from "@/lib/enquiry/cart-store";
import { formatPrice } from "@/lib/format";
import { calculateQuote, priceRange, type TaxSettings } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { NavIcon } from "@/components/ui/icons";

const MAX_QTY = 1_000_000;
const CUSTOM = "custom";
const MORE = "more";

interface Props {
  product: {
    id: string;
    slug: string;
    name: string;
    cover: ImageData | null;
    priceSuffix: string;
  };
  options: PriceOption[];
  currency: string;
  tax: TaxSettings;
  leadTime: string | null;
  deliveryNote: string;
  leadTimeNote: string;
}

/**
 * "Instant Price Quote" box: pick a quantity, then a logo option, and see the
 * price per piece, tax and total before adding the product to the enquiry list.
 * Prices are a guide only; the team confirms the final price by reply.
 */
export function PriceQuote({
  product,
  options,
  currency,
  tax,
  leadTime,
  deliveryNote,
  leadTimeNote,
}: Props) {
  const ids = useId();
  const [qtyChoice, setQtyChoice] = useState("");
  const [moreQty, setMoreQty] = useState("");
  const [optionId, setOptionId] = useState(options[0]?.id ?? CUSTOM);
  const [customText, setCustomText] = useState("");
  const [status, setStatus] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const money = (n: number) => formatPrice(n, currency);
  const taxSuffix = tax.enabled ? ` (incl. ${tax.label})` : "";
  const quantities = [
    ...new Set(options.flatMap((o) => o.tiers.map((t) => t.qty))),
  ].sort((a, b) => a - b);
  const largest = quantities[quantities.length - 1] ?? 0;
  const range = priceRange(options, tax);

  const isMore = qtyChoice === MORE;
  const quantity = isMore ? Number(moreQty) : Number(qtyChoice);
  const priceAt = (o: PriceOption) =>
    o.tiers.find((t) => t.qty === quantity)?.price ?? null;
  // An option is offered at a quantity when its price table has that row, even if the
  // price box was left empty (then the price isn't shown and the team replies with one).
  const isAvailable = (o: PriceOption) => isMore || o.tiers.some((t) => t.qty === quantity);

  const wantsCustom = optionId === CUSTOM;
  const option = wantsCustom
    ? null
    : (options.find((o) => o.id === optionId && isAvailable(o)) ??
      options.find(isAvailable) ??
      null);
  const unitPrice = option && !isMore ? priceAt(option) : null;
  const quote =
    unitPrice != null ? calculateQuote(unitPrice, quantity, tax) : null;
  const leadTimeText = leadTime
    ? `${leadTime}${leadTimeNote ? "*" : ""}`
    : null;
  const picture = option?.image ?? product.cover;

  function change(fn: () => void) {
    fn();
    setStatus(null);
  }

  function addToEnquiry() {
    if (
      isMore &&
      (!Number.isInteger(quantity) || quantity <= largest || quantity > MAX_QTY)
    ) {
      setStatus({
        kind: "error",
        text: `Please enter a whole number above ${largest.toLocaleString("en-SG")}.`,
      });
      return;
    }
    if (wantsCustom && customText.trim().length < 3) {
      setStatus({
        kind: "error",
        text: "Please tell us which customisation you need.",
      });
      return;
    }
    const result = enquiryCart.set({
      product_id: product.id,
      slug: product.slug,
      name: product.name,
      image: product.cover?.src ?? null,
      quantity,
      // Prices are worked out again on the server from these choices, never trusted from the browser.
      option_id: wantsCustom ? null : (option?.id ?? null),
      custom_request: wantsCustom ? customText.trim() : "",
    });
    setStatus(
      result.ok
        ? {
            kind: "success",
            text: `${quantity.toLocaleString("en-SG")} pcs of ${product.name} added to your enquiry.`,
          }
        : { kind: "error", text: result.error },
    );
  }

  return (
    <section
      aria-labelledby={`${ids}-title`}
      className="rounded-[var(--radius-card)] border border-line bg-background p-4 shadow-sm shadow-black/5 sm:p-6"
    >
      <h2
        id={`${ids}-title`}
        className="text-center font-heading text-xl font-bold text-foreground"
      >
        Instant Price Quote
      </h2>

      {!qtyChoice && range && (
        <p className="mt-3 text-center text-sm text-muted">
          From{" "}
          <span className="text-lg font-bold text-primary">
            {money(range.min)}
            {range.max > range.min && ` - ${money(range.max)}`}
          </span>{" "}
          {product.priceSuffix}
          {taxSuffix}
        </p>
      )}

      <label htmlFor={`${ids}-qty`} className="sr-only">
        Select quantity
      </label>
      <select
        id={`${ids}-qty`}
        value={qtyChoice}
        onChange={(e) => change(() => setQtyChoice(e.target.value))}
        className="mt-4 h-12 w-full cursor-pointer rounded-[var(--radius-control)] border-2 border-line bg-background px-4 text-center text-base font-bold text-foreground focus:border-primary focus:outline-none"
      >
        <option value="">Select Quantity</option>
        {quantities.map((q) => (
          <option key={q} value={String(q)}>
            {q.toLocaleString("en-SG")}
          </option>
        ))}
        <option value={MORE}>
          {(largest + 1).toLocaleString("en-SG")}+ or more (Request Quote)
        </option>
      </select>

      {qtyChoice && (
        <div className="mt-5 divide-y divide-line">
          {/* Price headline */}
          <div className="flex gap-4 pb-5">
            {picture && (
              <div className="relative size-20 shrink-0 overflow-hidden rounded-[var(--radius-control)] border border-line bg-surface sm:size-24">
                <Image
                  src={picture.src}
                  alt=""
                  fill
                  sizes="96px"
                  unoptimized={picture.isSvg}
                  className="object-contain"
                />
              </div>
            )}
            <div className="min-w-0 space-y-1 text-sm text-foreground">
              {quote ? (
                <>
                  <p>
                    <span className="text-3xl font-bold text-primary">
                      {money(quote.unitWithTax)}
                      {product.priceSuffix}
                    </span>{" "}
                    <span className="text-muted">{taxSuffix.trim()}</span>
                  </p>
                  {tax.enabled && (
                    <p>
                      <strong>
                        {money(quote.unitBeforeTax)}
                        {product.priceSuffix}
                      </strong>{" "}
                      before {tax.label}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p className="text-2xl font-bold text-primary">
                    {isMore || wantsCustom ? "Request a quote" : "Price on request"}
                  </p>
                  <p className="text-muted">
                    Add it to your enquiry and we will reply with the price for your order.
                  </p>
                </>
              )}
              {leadTimeText && (
                <p>
                  <strong>Lead time:</strong> {leadTimeText}
                </p>
              )}
              {quote && deliveryNote && (
                <p className="text-emerald-700">{deliveryNote}</p>
              )}
            </div>
          </div>

          {/* Logo options */}
          <QuoteRow label="Logo Options" labelId={`${ids}-options`}>
            <div
              role="radiogroup"
              aria-labelledby={`${ids}-options`}
              className="flex flex-wrap gap-2"
            >
              {options.map((o) => {
                const available = isAvailable(o);
                const selected = !wantsCustom && option?.id === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={!available}
                    onClick={() => change(() => setOptionId(o.id))}
                    className={`flex items-center gap-2.5 rounded-[var(--radius-control)] border px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      selected
                        ? "border-primary bg-primary-soft ring-1 ring-primary"
                        : "border-line hover:border-primary/60"
                    }`}
                  >
                    <OptionPicture image={o.image} method={o.method} />
                    <span>
                      <span className="block text-sm font-bold text-foreground">
                        {o.name}
                      </span>
                      {o.method && (
                        <span className="block text-xs text-muted">
                          {o.method}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                role="radio"
                aria-checked={wantsCustom}
                onClick={() => change(() => setOptionId(CUSTOM))}
                className={`flex items-center gap-2.5 rounded-[var(--radius-control)] border-2 border-dashed px-3 py-2 text-left transition-colors ${
                  wantsCustom
                    ? "border-primary bg-primary-soft"
                    : "border-line hover:border-primary/60"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-lg leading-none font-bold text-on-primary"
                >
                  +
                </span>
                <span>
                  <span className="block text-sm font-bold text-foreground">
                    I need another customisation
                  </span>
                  <span className="block text-xs text-muted">
                    Custom quote request
                  </span>
                </span>
              </button>
            </div>
            {wantsCustom && (
              <div className="mt-3">
                <label
                  htmlFor={`${ids}-custom`}
                  className="block text-sm font-bold text-foreground"
                >
                  What would you like?
                </label>
                <textarea
                  id={`${ids}-custom`}
                  value={customText}
                  maxLength={800}
                  rows={3}
                  onChange={(e) => change(() => setCustomText(e.target.value))}
                  placeholder="e.g. logo on front and back, name printing on sleeves"
                  className="mt-1.5 w-full rounded-[var(--radius-control)] border border-line bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
                />
              </div>
            )}
          </QuoteRow>

          {/* Summary */}
          <QuoteRow label="Summary">
            {isMore && (
              <div className="mb-3">
                <label
                  htmlFor={`${ids}-more`}
                  className="block text-sm font-bold text-foreground"
                >
                  How many pieces do you need?
                </label>
                <input
                  id={`${ids}-more`}
                  type="number"
                  inputMode="numeric"
                  min={largest + 1}
                  max={MAX_QTY}
                  step={1}
                  value={moreQty}
                  placeholder={`${largest + 1} or more`}
                  onChange={(e) => change(() => setMoreQty(e.target.value))}
                  className="mt-1.5 h-11 w-full max-w-48 rounded-[var(--radius-control)] border border-line bg-background px-4 text-base focus:border-primary focus:outline-none"
                />
              </div>
            )}
            <dl className="space-y-1 text-sm text-foreground">
              <SummaryLine term="Quantity">
                {Number.isInteger(quantity) && quantity > 0
                  ? `${quantity.toLocaleString("en-SG")} pieces`
                  : "-"}
              </SummaryLine>
              <SummaryLine term="Logo Options">
                {wantsCustom ? "Custom customisation" : option?.name}
              </SummaryLine>
              {leadTimeText && (
                <SummaryLine term="Lead Time">{leadTimeText}</SummaryLine>
              )}
              {quote ? (
                tax.enabled ? (
                  <>
                    <SummaryLine term={`Price Before ${tax.label}`}>
                      {money(quote.unitBeforeTax)}
                      {product.priceSuffix}
                    </SummaryLine>
                    <SummaryLine
                      term={`Price Inclusive ${tax.label} (${tax.rate}%)`}
                    >
                      {money(quote.unitWithTax)}
                      {product.priceSuffix}
                    </SummaryLine>
                    <SummaryLine
                      term={`Total Price (${quote.quantity.toLocaleString("en-SG")} pieces)`}
                    >
                      {money(quote.totalBeforeTax)} + {money(quote.totalTax)} (
                      {tax.rate}% {tax.label}) ={" "}
                      <strong>{money(quote.totalWithTax)}</strong> (incl.{" "}
                      {tax.label})
                    </SummaryLine>
                  </>
                ) : (
                  <>
                    <SummaryLine term="Price">
                      {money(quote.unitBeforeTax)}
                      {product.priceSuffix}
                    </SummaryLine>
                    <SummaryLine
                      term={`Total Price (${quote.quantity.toLocaleString("en-SG")} pieces)`}
                    >
                      <strong>{money(quote.totalWithTax)}</strong>
                    </SummaryLine>
                  </>
                )
              ) : (
                <SummaryLine term="Price">We will reply with the price</SummaryLine>
              )}
            </dl>
            {deliveryNote && (
              <p className="mt-3 rounded-[var(--radius-control)] border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                <strong>Delivery: </strong>
                {deliveryNote}
              </p>
            )}
            {leadTimeText && leadTimeNote && (
              <p className="mt-2 rounded-[var(--radius-control)] border border-amber-200 bg-amber-50 px-3 py-2 text-sm whitespace-pre-line text-amber-950">
                <strong>*</strong>
                {leadTimeNote}
              </p>
            )}
          </QuoteRow>

          <div className="pt-5">
            <Button size="lg" className="w-full" onClick={addToEnquiry}>
              Add to Enquiry
            </Button>
          </div>
        </div>
      )}

      <div role="status" aria-live="polite">
        {status && (
          <p
            className={`mt-3 rounded-[var(--radius-control)] px-3 py-2 text-sm ${
              status.kind === "success"
                ? "bg-primary-soft text-foreground"
                : "bg-red-50 text-red-700"
            }`}
          >
            {status.text}{" "}
            {status.kind === "success" && (
              <Link
                href="/enquiry"
                className="font-bold text-primary underline"
              >
                View enquiry list
              </Link>
            )}
          </p>
        )}
      </div>
    </section>
  );
}

function QuoteRow({
  label,
  labelId,
  children,
}: {
  label: string;
  labelId?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-3 py-5 sm:grid-cols-[8rem_1fr] sm:gap-4">
      <p id={labelId} className="text-sm font-bold text-foreground">
        {label}
      </p>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function SummaryLine({
  term,
  children,
}: {
  term: string;
  children: ReactNode;
}) {
  return (
    <div>
      <dt className="inline font-bold">{term}: </dt>
      <dd className="inline">{children}</dd>
    </div>
  );
}

function OptionPicture({
  image,
  method,
}: {
  image: ImageData | null;
  method: string;
}) {
  if (image) {
    return (
      <span className="relative size-8 shrink-0 overflow-hidden rounded-md bg-surface">
        <Image
          src={image.src}
          alt=""
          fill
          sizes="32px"
          unoptimized={image.isSvg}
          className="object-cover"
        />
      </span>
    );
  }
  // No picture uploaded: a simple icon instead.
  return (
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded-md bg-surface text-primary"
    >
      <NavIcon
        icon={/embroider/i.test(method) ? "sparkles" : "printer"}
        className="size-4"
      />
    </span>
  );
}

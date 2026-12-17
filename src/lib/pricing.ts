import { z } from "zod";

/**
 * Instant price quote maths, shared by the server (data readers, and later
 * the enquiry check) and the browser (the quote box). Money is calculated in
 * whole cents so rounding is always the same:
 *   unit incl. tax = unit before tax + tax, rounded to the cent
 *   total tax      = (unit before tax × quantity) × rate, rounded to the cent
 */

export const priceTierSchema = z.object({
  qty: z.number().int().min(1).max(1_000_000),
  // Per piece, before tax. null = this quantity is offered but the price isn't shown (we reply with a quote).
  price: z.number().min(0).max(100_000).nullable(),
});

/** Tiers sorted by quantity, one per quantity; invalid data becomes an empty list. */
export const priceTiersSchema = z
  .array(priceTierSchema)
  .max(50)
  .catch([])
  .transform((tiers) => {
    const byQty = new Map(tiers.map((t) => [t.qty, t.price]));
    return [...byQty].map(([qty, price]) => ({ qty, price })).sort((a, b) => a.qty - b.qty);
  });

export type PriceTier = z.infer<typeof priceTierSchema>;

export interface TaxSettings {
  enabled: boolean;
  label: string;
  rate: number; // percent, e.g. 9
}

export interface Quote {
  quantity: number;
  unitBeforeTax: number; // dollars
  unitWithTax: number;
  totalBeforeTax: number;
  totalTax: number;
  totalWithTax: number;
}

const toCents = (dollars: number) => Math.round(dollars * 100);
const fromCents = (cents: number) => cents / 100;

/** Per-piece price a visitor sees (with tax when tax is switched on). */
export function displayUnitPrice(unitBeforeTax: number, tax: TaxSettings): number {
  const cents = toCents(unitBeforeTax);
  return fromCents(tax.enabled ? Math.round((cents * (100 + tax.rate)) / 100) : cents);
}

export function calculateQuote(unitBeforeTax: number, quantity: number, tax: TaxSettings): Quote {
  const unitCents = toCents(unitBeforeTax);
  const totalCents = unitCents * quantity;
  const taxCents = tax.enabled ? Math.round((totalCents * tax.rate) / 100) : 0;
  return {
    quantity,
    unitBeforeTax: fromCents(unitCents),
    unitWithTax: displayUnitPrice(unitBeforeTax, tax),
    totalBeforeTax: fromCents(totalCents),
    totalTax: fromCents(taxCents),
    totalWithTax: fromCents(totalCents + taxCents),
  };
}

/** Lowest and highest per-piece price across all options, as visitors see it. */
export function priceRange(
  options: { tiers: PriceTier[] }[],
  tax: TaxSettings,
): { min: number; max: number } | null {
  const prices = options.flatMap((o) =>
    o.tiers.flatMap((t) => (t.price == null ? [] : [displayUnitPrice(t.price, tax)])),
  );
  return prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : null;
}

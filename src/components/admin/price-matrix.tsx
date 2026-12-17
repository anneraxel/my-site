"use client";

import { displayUnitPrice, type TaxSettings } from "@/lib/pricing";

/**
 * Price table for the Instant Price Quote, laid out like a spreadsheet:
 * one row per quantity, one column per logo option. Each cell is the price
 * per piece BEFORE tax; the website adds tax (e.g. 9% GST) when showing it.
 * An empty cell means "offered at this quantity, but no price shown": visitors can
 * still choose it and add it to their enquiry, and the team replies with a price.
 */
export interface PriceMatrix {
  quantities: string[];
  options: { name: string; method: string; prices: string[] }[];
}

export function PriceMatrixEditor({
  value,
  onChange,
  tax,
  currencySymbol,
  errors,
}: {
  value: PriceMatrix;
  onChange: (next: PriceMatrix) => void;
  tax: TaxSettings;
  currencySymbol: string;
  errors: Record<string, string>;
}) {
  const { quantities, options } = value;

  const setQty = (row: number, qty: string) =>
    onChange({ ...value, quantities: quantities.map((q, i) => (i === row ? qty : q)) });
  const setPrice = (col: number, row: number, price: string) =>
    onChange({
      ...value,
      options: options.map((o, c) => (c === col ? { ...o, prices: o.prices.map((p, r) => (r === row ? price : p)) } : o)),
    });
  const setOption = (col: number, patch: Partial<{ name: string; method: string }>) =>
    onChange({ ...value, options: options.map((o, c) => (c === col ? { ...o, ...patch } : o)) });

  const addRow = () => {
    const last = Number(quantities.at(-1));
    const next = Number.isFinite(last) && last > 0 ? String(last + 10) : "";
    onChange({ quantities: [...quantities, next], options: options.map((o) => ({ ...o, prices: [...o.prices, ""] })) });
  };
  const removeRow = (row: number) =>
    onChange({
      quantities: quantities.filter((_, i) => i !== row),
      options: options.map((o) => ({ ...o, prices: o.prices.filter((_, i) => i !== row) })),
    });
  const addOption = () =>
    onChange({ ...value, options: [...options, { name: "", method: "", prices: quantities.map(() => "") }] });
  const removeOption = (col: number) => onChange({ ...value, options: options.filter((_, c) => c !== col) });
  const moveOption = (col: number, dir: -1 | 1) => {
    const to = col + dir;
    if (to < 0 || to >= options.length) return;
    const next = [...options];
    [next[col], next[to]] = [next[to], next[col]];
    onChange({ ...value, options: next });
  };

  const duplicateQty = (row: number) => quantities[row] !== "" && quantities.indexOf(quantities[row]) !== row;
  const inputClass = "h-9 rounded-[var(--radius-control)] border border-line bg-background px-2 text-sm";
  const withTax = (price: string) => {
    const n = Number(price);
    return price !== "" && Number.isFinite(n) && tax.enabled ? `${currencySymbol}${displayUnitPrice(n, tax).toFixed(2)}` : "";
  };

  if (options.length === 0) {
    return (
      <div className="rounded-[var(--radius-control)] border border-dashed border-line p-6 text-center">
        <p className="text-sm text-muted">
          No logo options yet. Without them, the product page shows a simple quantity box and visitors ask for a quote.
        </p>
        <button type="button" onClick={addOption} className="mt-3 text-sm font-bold text-primary hover:underline">
          + Add a logo option
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* "relative" keeps the hidden screen-reader labels inside the scroll area */}
      <div className="relative overflow-x-auto rounded-[var(--radius-control)] border border-line">
        <table className="text-sm">
          <thead className="bg-surface align-top">
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-24 bg-surface px-2 py-2 text-left text-xs font-bold text-muted">
                Quantity
              </th>
              {options.map((o, c) => (
                <th key={c} scope="col" className="min-w-48 border-l border-line px-2 py-2 text-left font-normal">
                  <label className="block text-xs font-bold text-muted">
                    Option {c + 1} name
                    <input
                      value={o.name}
                      onChange={(e) => setOption(c, { name: e.target.value })}
                      placeholder="e.g. 1 Colour Logo (≤ 10cm)"
                      aria-invalid={errors[`price_options.${c}.name`] ? true : undefined}
                      className={`mt-0.5 w-full ${inputClass} ${errors[`price_options.${c}.name`] ? "border-red-600" : ""}`}
                    />
                  </label>
                  {errors[`price_options.${c}.name`] && (
                    <p className="mt-0.5 text-xs font-bold text-red-700">{errors[`price_options.${c}.name`]}</p>
                  )}
                  <label className="mt-1 block text-xs font-bold text-muted">
                    Print method
                    <input
                      value={o.method}
                      onChange={(e) => setOption(c, { method: e.target.value })}
                      placeholder="e.g. Silkscreen printing"
                      className={`mt-0.5 w-full ${inputClass}`}
                    />
                  </label>
                  <div className="mt-1 flex gap-1 text-xs">
                    <button type="button" onClick={() => moveOption(c, -1)} disabled={c === 0} className="rounded px-1.5 py-0.5 font-bold text-primary hover:bg-primary-soft disabled:opacity-30">
                      ←<span className="sr-only"> Move option {c + 1} left</span>
                    </button>
                    <button type="button" onClick={() => moveOption(c, 1)} disabled={c === options.length - 1} className="rounded px-1.5 py-0.5 font-bold text-primary hover:bg-primary-soft disabled:opacity-30">
                      →<span className="sr-only"> Move option {c + 1} right</span>
                    </button>
                    <button type="button" onClick={() => removeOption(c)} className="ml-auto rounded px-1.5 py-0.5 font-bold text-red-700 hover:bg-red-50">
                      Remove<span className="sr-only"> option {c + 1}</span>
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {quantities.map((q, r) => (
              <tr key={r} className="border-t border-line">
                <th scope="row" className="sticky left-0 z-10 bg-background px-2 py-1.5 text-left font-normal">
                  <div className="flex items-center gap-1">
                    <input
                      value={q}
                      onChange={(e) => setQty(r, e.target.value.replace(/[^\d]/g, ""))}
                      inputMode="numeric"
                      aria-label={`Quantity row ${r + 1}`}
                      aria-invalid={duplicateQty(r) ? true : undefined}
                      className={`${inputClass} w-16 ${duplicateQty(r) ? "border-red-600" : ""}`}
                    />
                    <button type="button" onClick={() => removeRow(r)} className="rounded px-1 text-lg leading-none text-muted hover:text-red-700" aria-label={`Remove quantity row ${r + 1}`}>
                      ×
                    </button>
                  </div>
                  {duplicateQty(r) && <p className="text-xs font-bold text-red-700">Used twice</p>}
                </th>
                {options.map((o, c) => (
                  <td key={c} className="border-l border-line px-2 py-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted">{currencySymbol}</span>
                      <input
                        value={o.prices[r] ?? ""}
                        onChange={(e) => setPrice(c, r, e.target.value.replace(/[^\d.]/g, ""))}
                        inputMode="decimal"
                        aria-label={`Price before ${tax.label} for ${q || "this quantity"} pieces, option ${c + 1}`}
                        placeholder="Quote"
                        className={`${inputClass} w-20`}
                      />
                      <span className="w-20 text-xs text-muted" aria-hidden="true">
                        {withTax(o.prices[r] ?? "")}
                      </span>
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <button type="button" onClick={addRow} className="font-bold text-primary hover:underline">
          + Add quantity
        </button>
        <button type="button" onClick={addOption} disabled={options.length >= 10} className="font-bold text-primary hover:underline disabled:opacity-40">
          + Add logo option
        </button>
      </div>
      <p className="text-xs text-muted">
        Type prices per piece <strong>before {tax.label}</strong>. The grey number beside each price is what visitors see
        {tax.enabled ? ` (incl. ${tax.rate}% ${tax.label})` : ""}. Leave a box <strong>empty</strong> to hide the price: visitors still choose the quantity and logo
        option and add it to their enquiry, and you reply with the price. Larger quantities than your last row show &quot;Request Quote&quot;.
      </p>
    </div>
  );
}

/** Saved price options → spreadsheet layout. */
export function toMatrix(options: { name: string; method: string; tiers: { qty: number; price: number | null }[] }[]): PriceMatrix {
  const qtys = [...new Set(options.flatMap((o) => o.tiers.map((t) => t.qty)))].sort((a, b) => a - b);
  return {
    quantities: qtys.map(String),
    options: options.map((o) => ({
      name: o.name,
      method: o.method,
      prices: qtys.map((q) => {
        const t = o.tiers.find((x) => x.qty === q);
        return t?.price != null ? String(t.price) : "";
      }),
    })),
  };
}

/** Spreadsheet layout → price options to save (an empty price cell is saved as "no price shown"). */
export function fromMatrix(m: PriceMatrix): { name: string; method: string; tiers: { qty: number; price: number | null }[] }[] {
  return m.options.map((o) => ({
    name: o.name,
    method: o.method,
    tiers: m.quantities.flatMap((q, r) => {
      const price = o.prices[r] ?? "";
      return q !== "" ? [{ qty: Number(q), price: price === "" ? null : Number(price) }] : [];
    }),
  }));
}

"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { duplicateProduct, type ProductActionResult } from "@/lib/actions/products";
import { ActionMessage, toneFor } from "./action-message";
import { Card, PrimaryButton, SelectField } from "./form-fields";

/**
 * On "Add product": pick an existing product, make a copy of it and open the
 * copy, so a new product doesn't have to be filled in from zero.
 */
export function StartFromCopy({ products }: { products: { id: string; name: string; code: string }[] }) {
  const router = useRouter();
  const [chosen, setChosen] = useState("");
  const [result, setResult] = useState<ProductActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  if (products.length === 0) return null;

  const copy = () => {
    if (!chosen) {
      setResult({ ok: false, message: "Choose a product to copy first." });
      return;
    }
    setResult(null);
    startTransition(async () => {
      const r = await duplicateProduct(chosen);
      if (r.ok && r.id) {
        router.push(`/admin/products/${r.id}`);
        return;
      }
      setResult(r);
    });
  };

  return (
    <Card
      title="Start from a copy (optional)"
      description="Copies everything from an existing product (details, pictures, prices, categories) into a new product that is switched Off. Or skip this and fill in the empty form below."
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-64 flex-1">
          <SelectField
            label="Product to copy"
            value={chosen}
            onChange={setChosen}
            options={[
              { value: "", label: "Choose a product…" },
              ...products.map((p) => ({ value: p.id, label: p.code ? `${p.name} (${p.code})` : p.name })),
            ]}
          />
        </div>
        <PrimaryButton busy={pending} busyLabel="Copying…" onClick={copy} disabled={pending}>
          Copy and edit
        </PrimaryButton>
      </div>
      {result && <ActionMessage tone={toneFor(result)}>{result.message}</ActionMessage>}
    </Card>
  );
}

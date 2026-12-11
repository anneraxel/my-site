"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { enquiryCart } from "@/lib/enquiry/cart-store";
import { Button } from "@/components/ui/button";

const MAX_QTY = 1_000_000;

interface Props {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  minQty: number;
}

/**
 * Quantity box + "Add to enquiry" button. The enquiry list lives in the
 * visitor's browser until they send it from the /enquiry page.
 */
export function AddToEnquiry({ productId, slug, name, image, minQty }: Props) {
  const min = Math.max(1, minQty);
  const [quantity, setQuantity] = useState(String(min));
  const [status, setStatus] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < min || qty > MAX_QTY) {
      setStatus({
        kind: "error",
        text: `Please enter a whole number from ${min.toLocaleString("en-SG")} to ${MAX_QTY.toLocaleString("en-SG")}.`,
      });
      return;
    }
    setBusy(true);
    const result = enquiryCart.add({ product_id: productId, slug, name, image, quantity: qty });
    setBusy(false);
    setStatus(
      result.ok
        ? { kind: "success", text: `Added ${qty.toLocaleString("en-SG")} pcs to your enquiry.` }
        : { kind: "error", text: result.error },
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
      <div>
        <label htmlFor="enquiry-qty" className="block text-sm font-bold text-foreground">
          Quantity
        </label>
        <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
          <input
            id="enquiry-qty"
            type="number"
            inputMode="numeric"
            min={min}
            max={MAX_QTY}
            step={1}
            value={quantity}
            onChange={(e) => {
              setQuantity(e.target.value);
              setStatus(null);
            }}
            aria-describedby="enquiry-qty-hint enquiry-status"
            className="h-11 w-full rounded-[var(--radius-control)] border border-line bg-background px-4 text-base focus:border-primary focus:outline-none sm:w-36"
          />
          <Button type="submit" size="md" disabled={busy} className="sm:flex-1">
            {busy ? "Adding…" : "Add to enquiry"}
          </Button>
        </div>
        <p id="enquiry-qty-hint" className="mt-1.5 text-xs text-muted">
          Minimum order: {min.toLocaleString("en-SG")} pcs
        </p>
      </div>

      <div id="enquiry-status" role="status" aria-live="polite">
        {status && (
          <p
            className={`rounded-[var(--radius-control)] px-3 py-2 text-sm ${
              status.kind === "success" ? "bg-primary-soft text-foreground" : "bg-red-50 text-red-700"
            }`}
          >
            {status.text}{" "}
            {status.kind === "success" && (
              <Link href="/enquiry" className="font-bold text-primary underline">
                View enquiry list
              </Link>
            )}
          </p>
        )}
      </div>
    </form>
  );
}

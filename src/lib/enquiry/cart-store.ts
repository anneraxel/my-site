"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";

/**
 * The visitor's enquiry list ("quote cart"), kept in the browser's
 * localStorage so it survives reloads. It is not trusted by the server:
 * when the enquiry is sent, product names come from the database.
 */

const STORAGE_KEY = "enquiry-cart-v1";
const MAX_ITEMS = 50; // same limit as submit_enquiry() in the database

const cartItemSchema = z.object({
  product_id: z.uuid(),
  slug: z.string().max(120),
  name: z.string().max(200),
  image: z.string().max(500).nullable(),
  quantity: z.number().int().min(1).max(1_000_000),
  notes: z.string().max(1000),
  /** Logo option picked in the Instant Price Quote (null = none / not priced). */
  option_id: z.uuid().nullable().default(null),
  /** Text from "I need another customisation". */
  custom_request: z.string().max(800).default(""),
});
const cartSchema = z.array(cartItemSchema).max(MAX_ITEMS);

export type CartItem = z.infer<typeof cartItemSchema>;

/** What callers pass in: the optional fields can be left out. */
export type CartItemInput = Pick<CartItem, "product_id" | "slug" | "name" | "image" | "quantity"> &
  Partial<Pick<CartItem, "notes" | "option_id" | "custom_request">>;

const withDefaults = (item: CartItemInput): CartItem => ({ notes: "", option_id: null, custom_request: "", ...item });

const EMPTY: CartItem[] = [];
let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY;
const listeners = new Set<() => void>();

function read(): CartItem[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return EMPTY; // storage blocked (e.g. strict privacy mode)
  }
  if (raw === cachedRaw) return cachedItems;
  cachedRaw = raw;
  if (!raw) {
    cachedItems = EMPTY;
  } else {
    try {
      const parsed = cartSchema.safeParse(JSON.parse(raw));
      cachedItems = parsed.success ? parsed.data : EMPTY;
    } catch {
      cachedItems = EMPTY;
    }
  }
  return cachedItems;
}

function write(items: CartItem[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage full or blocked: keep working for this page view only.
    cachedRaw = null;
    cachedItems = items;
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener(); // another tab changed the list
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useEnquiryCart(): CartItem[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** Number of different products in the list (shown on the header badge). */
export function useEnquiryCount(): number {
  return useEnquiryCart().length;
}

export const enquiryCart = {
  add(item: CartItemInput) {
    const items = read();
    const existing = items.find((i) => i.product_id === item.product_id);
    if (existing) {
      write(
        items.map((i) =>
          i.product_id === item.product_id
            ? { ...i, quantity: Math.min(i.quantity + item.quantity, 1_000_000) }
            : i,
        ),
      );
      return { ok: true as const };
    }
    if (items.length >= MAX_ITEMS) {
      return { ok: false as const, error: `You can add up to ${MAX_ITEMS} products to one enquiry.` };
    }
    write([...items, withDefaults(item)]);
    return { ok: true as const };
  },
  /** Add a product, or replace its quantity and notes if it is already in the list. */
  set(item: CartItemInput) {
    const items = read();
    const next = withDefaults(item);
    if (items.some((i) => i.product_id === item.product_id)) {
      write(items.map((i) => (i.product_id === item.product_id ? next : i)));
      return { ok: true as const };
    }
    if (items.length >= MAX_ITEMS) {
      return { ok: false as const, error: `You can add up to ${MAX_ITEMS} products to one enquiry.` };
    }
    write([...items, next]);
    return { ok: true as const };
  },
  update(productId: string, changes: Partial<Pick<CartItem, "quantity" | "notes">>) {
    write(read().map((i) => (i.product_id === productId ? { ...i, ...changes } : i)));
  },
  remove(productId: string) {
    write(read().filter((i) => i.product_id !== productId));
  },
  clear() {
    write([]);
  },
};

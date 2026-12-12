"use server";

import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { categorySiblingIds, categoryUsage, collectionIds, collectionUsage } from "@/lib/data/admin";
import { categoryFormSchema, collectionFormSchema, idSchema, orderSchema, visibilitySchema } from "@/lib/validation/catalog";
import { failed, invalid, notConnected, type ActionResult } from "./result";

/**
 * Category and collection writes (admin). Role checked and input validated
 * on the server first.
 * NOT CONNECTED (Phase 3): nothing is stored yet. Phase 4 writes to the
 * categories / tags tables (which save immediately, no drafts) and
 * revalidates the public pages.
 */

const saveInput = (schema: z.ZodType) => z.object({ id: idSchema.nullable(), values: schema });

export async function saveCategory(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const parsed = saveInput(categoryFormSchema).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { id, values } = parsed.data as { id: string | null; values: z.infer<typeof categoryFormSchema> };
  if (id && values.parent_id === id) return failed("A category cannot be inside itself.");
  if (id && values.parent_id && (await categoryUsage(id)).children > 0) {
    return failed("This category has its own subcategories, so it cannot become a subcategory (only two levels are allowed).");
  }
  return notConnected();
}

export async function deleteCategory(id: unknown): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return failed("That category could not be found.");
  const usage = await categoryUsage(parsed.data);
  if (usage.children > 0) return failed(`This category still has ${usage.children} subcategories. Move or delete them first.`);
  if (usage.products > 0) return failed(`This category still contains ${usage.products} products. Move them to another category first.`);
  return notConnected("Not deleted");
}

export async function saveCategoryOrder(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) return failed("The new order could not be read. Please reload the page and try again.");
  const { parent_id, ids } = parsed.data;
  if (!sameSet(ids, await categorySiblingIds(parent_id))) {
    return failed("The list changed while you were sorting. Please reload the page and try again.");
  }
  return notConnected("Order not saved");
}

export async function setCategoryVisible(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const parsed = visibilitySchema.safeParse(input);
  if (!parsed.success) return failed("That category could not be found.");
  return notConnected(parsed.data.is_visible ? "Not switched on" : "Not switched off");
}

export async function saveCollection(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const parsed = saveInput(collectionFormSchema).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  return notConnected();
}

export async function deleteCollection(id: unknown): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return failed("That collection could not be found.");
  // Products simply leave the collection (the products themselves stay).
  await collectionUsage(parsed.data);
  return notConnected("Not deleted");
}

export async function saveCollectionOrder(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) return failed("The new order could not be read. Please reload the page and try again.");
  if (!sameSet(parsed.data.ids, await collectionIds())) {
    return failed("The list changed while you were sorting. Please reload the page and try again.");
  }
  return notConnected("Order not saved");
}

export async function setCollectionVisible(input: unknown): Promise<ActionResult> {
  await requireRole("editor");
  const parsed = visibilitySchema.safeParse(input);
  if (!parsed.success) return failed("That collection could not be found.");
  return notConnected(parsed.data.is_visible ? "Not switched on" : "Not switched off");
}

function sameSet(a: string[], b: string[]): boolean {
  return a.length === b.length && new Set(a).size === a.length && b.every((id) => a.includes(id));
}

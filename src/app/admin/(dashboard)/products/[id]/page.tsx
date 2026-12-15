import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { getAdminProduct } from "@/lib/data/admin";
import { productIdSchema } from "@/lib/validation/product";
import { getProductEditorContext } from "@/lib/admin/product-editor-data";
import { toProductTab } from "@/lib/admin/product-tabs";
import { ProductEditor } from "@/components/admin/product-editor";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Edit product" };

/** /admin/products/[id] (add ?tab=price etc. to open a particular tab) */
export default function EditProductPage(props: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-[var(--radius-card)] bg-line/60" aria-label="Loading product" />}>
      <EditProduct params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function EditProduct({ params, searchParams }: Pick<PageProps<"/admin/products/[id]">, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!productIdSchema.safeParse(id).success) notFound();
  const [session, product, context] = await Promise.all([requireRole("editor"), getAdminProduct(id), getProductEditorContext()]);
  if (!product) notFound();
  return (
    <ProductEditor
      key={product.id}
      product={product}
      canDelete={roleAtLeast(session.role, "admin")}
      initialTab={toProductTab(query.tab)}
      {...context}
    />
  );
}

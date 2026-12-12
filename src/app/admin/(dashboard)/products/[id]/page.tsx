import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { getAdminProduct } from "@/lib/data/admin";
import { productIdSchema } from "@/lib/validation/product";
import { getProductEditorContext } from "@/lib/admin/product-editor-data";
import { ProductEditor } from "@/components/admin/product-editor";

export const metadata: Metadata = { title: "Edit product" };

/** /admin/products/[id] */
export default function EditProductPage(props: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-[40rem] max-w-6xl animate-pulse rounded-[var(--radius-card)] bg-line/60" aria-label="Loading product" />}>
      <EditProduct params={props.params} />
    </Suspense>
  );
}

async function EditProduct({ params }: Pick<PageProps<"/admin/products/[id]">, "params">) {
  const { id } = await params;
  if (!productIdSchema.safeParse(id).success) notFound();
  const [session, product, context] = await Promise.all([requireRole("editor"), getAdminProduct(id), getProductEditorContext()]);
  if (!product) notFound();
  return <ProductEditor key={product.id} product={product} canDelete={roleAtLeast(session.role, "admin")} {...context} />;
}

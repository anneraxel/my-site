import type { Metadata } from "next";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { EMPTY_PRODUCT_VALUES, getAdminProducts } from "@/lib/data/admin";
import { getProductEditorContext } from "@/lib/admin/product-editor-data";
import { ProductEditor } from "@/components/admin/product-editor";
import { StartFromCopy } from "@/components/admin/start-from-copy";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Add product" };

/** /admin/products/new */
export default async function NewProductPage() {
  const [session, context, products] = await Promise.all([
    requireRole("editor"),
    getProductEditorContext(),
    getAdminProducts(),
  ]);
  const choices = products
    .map((p) => ({ id: p.id, name: p.name, code: p.code }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="space-y-6">
      <StartFromCopy products={choices} />
      <ProductEditor
        product={{ id: null, status: "draft", updatedAt: null, values: EMPTY_PRODUCT_VALUES }}
        canDelete={roleAtLeast(session.role, "admin")}
        {...context}
      />
    </div>
  );
}

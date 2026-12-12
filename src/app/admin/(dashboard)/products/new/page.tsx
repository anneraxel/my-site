import type { Metadata } from "next";
import { requireRole, roleAtLeast } from "@/lib/auth";
import { EMPTY_PRODUCT_VALUES } from "@/lib/data/admin";
import { getProductEditorContext } from "@/lib/admin/product-editor-data";
import { ProductEditor } from "@/components/admin/product-editor";

export const metadata: Metadata = { title: "Add product" };

/** /admin/products/new */
export default async function NewProductPage() {
  const [session, context] = await Promise.all([requireRole("editor"), getProductEditorContext()]);
  return (
    <ProductEditor
      product={{ id: null, status: "draft", updatedAt: null, values: EMPTY_PRODUCT_VALUES }}
      canDelete={roleAtLeast(session.role, "admin")}
      {...context}
    />
  );
}

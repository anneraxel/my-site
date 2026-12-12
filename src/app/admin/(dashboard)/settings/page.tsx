import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getAdminSettings, getImageChoices } from "@/lib/data/admin";
import { SettingsEditor } from "@/components/admin/settings-editor";

export const metadata: Metadata = { title: "Site settings" };

/** /admin/settings (admin and owner only). */
export default async function AdminSettingsPage() {
  const [, settings, images] = await Promise.all([requireRole("admin"), getAdminSettings(), getImageChoices()]);
  return <SettingsEditor initial={settings} images={images} />;
}

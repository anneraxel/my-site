import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { getAdminSettings, getImageChoices } from "@/lib/data/admin";
import { SettingsEditor } from "@/components/admin/settings-editor";

// Admin pages read the signed-in person's data on every visit, so they wait for it
// (with the loading placeholder) instead of appearing instantly.
export const instant = false;

export const metadata: Metadata = { title: "Site settings" };

/** /admin/settings (admin and owner only). */
export default async function AdminSettingsPage() {
  const [, settings, images] = await Promise.all([requireRole("admin"), getAdminSettings(), getImageChoices()]);
  return <SettingsEditor initial={settings} images={images} />;
}

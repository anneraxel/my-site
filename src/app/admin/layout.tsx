import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ADMIN_PREVIEW_ENABLED } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

/**
 * Everything under /admin.
 * Until Phase 4 adds real sign-in, the admin only exists on Rachelle's
 * computer (npm run dev). On the public website /admin is "not found".
 */
export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  if (!ADMIN_PREVIEW_ENABLED) notFound();
  return children;
}

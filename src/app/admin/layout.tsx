import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

/**
 * Everything under /admin. Signing in is required for every page except the
 * login page (see src/proxy.ts and requireRole in src/lib/auth.ts).
 */
export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return children;
}

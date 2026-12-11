import type { Metadata } from "next";
import { getBranding, getSiteSettings } from "@/lib/data/settings";
import { themeStyle } from "@/lib/brand/theme";
import { Nunito_Sans } from "next/font/google";
import "./globals.css";

/** Free Avenir look-alike for devices without Avenir (files are stored with the site, not loaded from Google). */
const nunitoSans = Nunito_Sans({ subsets: ["latin"], variable: "--font-nunito-sans", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const { settings, logo } = await getBranding();
  return {
    title: { default: settings.site_name, template: settings.seo.title_template },
    description: settings.seo.default_description || settings.tagline || undefined,
    icons: logo ? { icon: logo.src } : undefined,
  };
}

/**
 * Root layout shared by the public site and (from Phase 3) the admin.
 * Brand colours and fonts from site settings become CSS variables here.
 */
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const settings = await getSiteSettings();
  return (
    <html lang="en" className={`h-full ${nunitoSans.variable}`} style={themeStyle(settings)}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}

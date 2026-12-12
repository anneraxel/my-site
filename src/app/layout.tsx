import type { Metadata } from "next";
import { getBranding, getSiteSettings } from "@/lib/data/settings";
import { getMediaById } from "@/lib/data/media";
import { siteUrl } from "@/lib/site-url";
import { themeStyle } from "@/lib/brand/theme";
import { Nunito_Sans, Poppins } from "next/font/google";
import "./globals.css";

/** Free Avenir look-alike for devices without Avenir (files are stored with the site, not loaded from Google). */
const nunitoSans = Nunito_Sans({ subsets: ["latin"], variable: "--font-nunito-sans", display: "swap", preload: false });

/** Poppins, the site font Rachelle chose (Dec 2026). Regular and bold are the weights the site uses. */
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-poppins", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const { settings, logo } = await getBranding();
  const shareImage = await getMediaById(settings.seo.og_image_media_id);
  const images =
    shareImage && !shareImage.isSvg
      ? [{ url: shareImage.src, alt: shareImage.alt, width: shareImage.width ?? undefined, height: shareImage.height ?? undefined }]
      : undefined;
  return {
    metadataBase: siteUrl(),
    title: { default: settings.site_name, template: settings.seo.title_template },
    description: settings.seo.default_description || settings.tagline || undefined,
    icons: logo ? { icon: logo.src } : undefined,
    // Preview when a link is shared on WhatsApp, Facebook, LinkedIn …
    openGraph: { type: "website", siteName: settings.site_name, locale: "en_SG", images },
    twitter: { card: images ? "summary_large_image" : "summary" },
  };
}

/**
 * Root layout shared by the public site and (from Phase 3) the admin.
 * Brand colours and fonts from site settings become CSS variables here.
 */
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const settings = await getSiteSettings();
  return (
    <html lang="en" className={`h-full ${poppins.variable} ${nunitoSans.variable}`} style={themeStyle(settings)}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}

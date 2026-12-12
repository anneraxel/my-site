import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedPage } from "@/lib/data/pages";
import { getBranding } from "@/lib/data/settings";
import { absoluteUrl } from "@/lib/site-url";
import { RenderBlocks } from "@/components/sections/render-blocks";
import { CatalogLayout } from "@/components/site/catalog-layout";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPage("home");
  return {
    // The homepage's SEO title is used in full, without " | VMOM" added after it.
    title: page?.seo_title ? { absolute: page.seo_title } : undefined,
    description: page?.seo_description || undefined,
    alternates: { canonical: "/" },
  };
}

/**
 * Homepage: the "home" page's sections, with the catalogue sidebar on the
 * left on large screens (layout Rachelle chose, modelled on the reference).
 */
export default async function HomePage() {
  const [page, { settings, logo }] = await Promise.all([getPublishedPage("home"), getBranding()]);
  if (!page) notFound();

  // Banners at the start of the page span the full width, edge to edge, above the sidebar.
  const firstOther = page.blocks.findIndex((b) => b.type !== "hero_slider");
  const split = firstOther === -1 ? page.blocks.length : firstOther;
  const banners = page.blocks.slice(0, split);
  const rest = page.blocks.slice(split);
  // A "split" hero with a heading becomes the page's main heading.
  const heroHasTitle = banners.some((b) => b.type === "hero_slider" && b.props.layout === "split" && b.props.heading);

  // Structured data so Google knows the business name, address, phone and map (helps Google Maps and "near me" searches).
  const { contact } = settings;
  const postalCode = contact.address.match(/\b(\d{6})\b/)?.[1];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: settings.site_name,
    description: settings.seo.default_description || undefined,
    url: absoluteUrl("/"),
    logo: logo && !logo.isSvg ? absoluteUrl(logo.src) : undefined,
    image: logo ? absoluteUrl(logo.src) : undefined,
    telephone: contact.phone || undefined,
    email: contact.email || undefined,
    address: contact.address
      ? {
          "@type": "PostalAddress",
          streetAddress: contact.address,
          postalCode,
          addressCountry: "SG",
        }
      : undefined,
    hasMap: contact.map_url || undefined,
    currenciesAccepted: settings.currency,
  };

  return (
    <>
      <script
        type="application/ld+json"
        // JSON is escaped so settings text can never close the <script> tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <CatalogLayout hero={banners.length > 0 ? <RenderBlocks blocks={banners} fullWidth /> : undefined}>
        <RenderBlocks blocks={rest} titleTaken={heroHasTitle} />
      </CatalogLayout>
    </>
  );
}

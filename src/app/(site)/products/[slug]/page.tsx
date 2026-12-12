import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAllProductSlugs, getProductBySlug } from "@/lib/data/products";
import { getSiteSettings } from "@/lib/data/settings";
import { formatPrice } from "@/lib/format";
import { sanitizeRichText } from "@/lib/sanitize";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { AddToEnquiry } from "@/components/site/add-to-enquiry";
import { PriceQuote } from "@/components/site/price-quote";
import { ProductGallery } from "@/components/site/product-gallery";
import { Container } from "@/components/ui/container";
import { InfoIcon } from "@/components/ui/icons";
import { SectionCard } from "@/components/ui/section-card";

export async function generateStaticParams() {
  return (await getAllProductSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  const cover = product.images[0];
  return {
    title: product.seo_title || product.name,
    description:
      product.seo_description || product.short_description || undefined,
    openGraph:
      cover && !cover.isSvg
        ? { images: [{ url: cover.src, alt: cover.alt }] }
        : undefined,
    alternates: { canonical: `/products/${product.slug}` },
  };
}

/** /products/[slug]: one product with pictures, price, quantity and details. */
export default function ProductPage(props: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={props.params} />
    </Suspense>
  );
}

async function ProductContent({
  params,
}: Pick<PageProps<"/products/[slug]">, "params">) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    getProductBySlug(slug),
    getSiteSettings(),
  ]);
  if (!product) notFound();

  const { image_note, info_note, delivery_note, lead_time_note } =
    settings.product_page;
  const descriptionHtml = sanitizeRichText(product.description);
  const cover = product.images[0] ?? null;

  // Structured data so search engines understand this is a product.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.code ?? undefined,
    description: product.short_description || undefined,
    image: product.images.map((i) => i.src),
    brand: { "@type": "Brand", name: settings.site_name },
    offers:
      product.price_from != null
        ? {
            "@type": "Offer",
            priceCurrency: settings.currency,
            price: product.price_from.toFixed(2),
            availability: "https://schema.org/InStock",
          }
        : undefined,
  };

  return (
    <div className="bg-surface">
      <script
        type="application/ld+json"
        // JSON is escaped so product text can never close the <script> tag.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Products", href: "/products" },
          ...(product.parentCategory
            ? [
                {
                  label: product.parentCategory.name,
                  href: product.parentCategory.href,
                },
              ]
            : []),
          ...(product.category
            ? [{ label: product.category.name, href: product.category.href }]
            : []),
          { label: product.name },
        ]}
      />

      <Container className="py-6 lg:py-10">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10">
          {/* Left: pictures and the colour note */}
          <div className="space-y-4">
            <SectionCard className="!p-3 sm:!p-4">
              <ProductGallery images={product.images} name={product.name} />
            </SectionCard>
            {image_note && (
              <p className="flex gap-3 rounded-[var(--radius-control)] border border-line bg-background px-4 py-3 text-sm leading-relaxed text-foreground">
                <InfoIcon
                  className="mt-0.5 size-5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="whitespace-pre-line">{image_note}</span>
              </p>
            )}
          </div>

          {/* Right: name, price, quantity, description */}
          <div className="min-w-0 space-y-6">
            <div>
              {product.badge && (
                <span
                  className={`mb-2 inline-block rounded-md px-2 py-1 text-xs font-bold ${
                    product.badge.toLowerCase().startsWith("best seller")
                      ? "bg-secondary text-on-secondary"
                      : "border border-primary bg-background text-primary"
                  }`}
                >
                  {product.badge}
                </span>
              )}
              <h1 className="font-heading text-2xl font-bold text-foreground sm:text-3xl">
                {product.name}
              </h1>
              {product.code && (
                <p className="mt-1 text-sm text-muted">
                  Product code: {product.code}
                </p>
              )}
            </div>

            {product.priceOptions.length > 0 ? (
              <PriceQuote
                product={{
                  id: product.id,
                  slug: product.slug,
                  name: product.name,
                  cover,
                  priceSuffix: product.price_suffix,
                }}
                options={product.priceOptions}
                currency={settings.currency}
                tax={settings.tax}
                leadTime={product.lead_time}
                deliveryNote={delivery_note}
                leadTimeNote={lead_time_note}
              />
            ) : (
              <SectionCard aria-labelledby="price-heading">
                <h2
                  id="price-heading"
                  className="text-sm font-bold tracking-wide text-muted uppercase"
                >
                  {product.price_from != null
                    ? "Price guide"
                    : "Custom-made item"}
                </h2>
                <p className="mt-1 text-foreground">
                  {product.price_from != null ? (
                    <>
                      From{" "}
                      <span className="text-3xl font-bold text-primary">
                        {formatPrice(product.price_from, settings.currency)}
                      </span>{" "}
                      <span className="text-muted">{product.price_suffix}</span>
                    </>
                  ) : (
                    <span className="text-2xl font-bold text-primary">
                      Request a quote
                    </span>
                  )}
                </p>
                {product.lead_time && (
                  <p className="mt-1 text-sm text-muted">
                    Production time: {product.lead_time}
                  </p>
                )}
                <div className="mt-5 border-t border-line pt-5">
                  <AddToEnquiry
                    productId={product.id}
                    slug={product.slug}
                    name={product.name}
                    image={cover?.src ?? null}
                    minQty={product.min_order_qty ?? 1}
                  />
                </div>
              </SectionCard>
            )}

            <SectionCard aria-labelledby="details-heading">
              <h2
                id="details-heading"
                className="font-heading text-xl font-bold text-foreground"
              >
                Product details
              </h2>
              {descriptionHtml && (
                <div
                  className="rich-text mt-3"
                  dangerouslySetInnerHTML={{ __html: descriptionHtml }}
                />
              )}
              {product.specs.length > 0 && (
                <dl className="mt-5 divide-y divide-line rounded-[var(--radius-control)] border border-line text-sm">
                  {product.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="grid grid-cols-[8rem_1fr] gap-3 px-4 py-2.5 sm:grid-cols-[10rem_1fr]"
                    >
                      <dt className="font-bold text-foreground">
                        {spec.label}
                      </dt>
                      <dd className="text-foreground">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {info_note && (
                <p className="mt-5 flex gap-3 rounded-r-[var(--radius-control)] border-l-4 border-primary bg-primary-soft px-4 py-3 text-sm leading-relaxed text-foreground">
                  <InfoIcon
                    className="mt-0.5 size-5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="whitespace-pre-line">{info_note}</span>
                </p>
              )}
            </SectionCard>
          </div>
        </div>
      </Container>
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="bg-surface">
      <div className="h-11 border-b border-line bg-primary-soft" />
      <Container className="grid gap-6 py-10 lg:grid-cols-[5fr_6fr] lg:gap-10">
        <div className="aspect-square animate-pulse rounded-[var(--radius-card)] bg-background" />
        <div className="space-y-6">
          <div className="h-9 w-2/3 animate-pulse rounded-lg bg-line" />
          <div className="h-48 animate-pulse rounded-[var(--radius-card)] bg-background" />
          <div className="h-80 animate-pulse rounded-[var(--radius-card)] bg-background" />
        </div>
      </Container>
    </div>
  );
}

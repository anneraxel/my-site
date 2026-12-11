import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/data/settings";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { EnquiryCart } from "@/components/site/enquiry-cart";
import { Container } from "@/components/ui/container";
import { CartIcon } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Your Enquiry List",
  robots: { index: false }, // personal list, nothing for search engines here
};

/** /enquiry: the visitor's enquiry list (kept in their browser) and the "Submit details" form. */
export default async function EnquiryPage() {
  const settings = await getSiteSettings();
  const { delivery_note, lead_time_note } = settings.product_page;

  return (
    <div className="bg-surface">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Your Enquiry List" }]} />
      <Container className="space-y-6 py-6 lg:py-8">
        <div>
          <h1 className="flex items-center gap-3 font-heading text-2xl font-bold text-foreground sm:text-3xl">
            <CartIcon size={28} aria-hidden="true" className="text-primary" />
            Your Enquiry List
          </h1>
          <p className="mt-4 inline-block rounded-[var(--radius-control)] border border-line bg-background px-4 py-3 text-sm text-foreground">
            You can add more products before sending your enquiry.
          </p>
        </div>
        <EnquiryCart
          currency={settings.currency}
          tax={settings.tax}
          deliveryNote={delivery_note}
          leadTimeNote={lead_time_note}
        />
      </Container>
    </div>
  );
}

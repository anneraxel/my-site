import { getBranding } from "@/lib/data/settings";
import { getMenu } from "@/lib/data/menus";
import { telHref } from "@/lib/contact-links";
import { Container } from "@/components/ui/container";
import { PhoneIcon } from "@/components/ui/icons";
import { Logo } from "./logo";
import { SearchForm } from "./search-form";
import { EnquiryButton } from "./enquiry-button";
import { MainNav } from "./main-nav";
import { MobileNav } from "./mobile-nav";

/**
 * Site header: one row with logo, search, menu and enquiry button
 * (layout modelled on the reference site, as Rachelle asked).
 * Logo, menu and contact details all come from the database.
 * The header is `sticky`, so the drop-down panels position against it.
 */
export async function Header() {
  const [branding, menu] = await Promise.all([getBranding(), getMenu("header")]);
  const { phone } = branding.settings.contact;
  const phoneLink = telHref(phone);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-background">
      <Container className="flex h-18 items-center gap-3 sm:gap-5 lg:h-20">
        <div className="lg:hidden">
          <MobileNav
            items={menu}
            search={<SearchForm id="search-mobile-menu" />}
            footer={
              phoneLink && (
                <a href={phoneLink} className="inline-flex items-center gap-2 font-bold text-primary hover:underline">
                  <PhoneIcon size={16} />
                  {phone}
                </a>
              )
            }
          />
        </div>

        <Logo branding={branding} height={40} />

        <div className="hidden max-w-xl min-w-0 flex-1 md:block">
          <SearchForm id="search-header" />
        </div>

        <div className="ml-auto hidden lg:block">
          <MainNav items={menu} />
        </div>

        <div className="ml-auto lg:ml-0">
          <EnquiryButton />
        </div>
      </Container>

      <Container className="pb-3 md:hidden">
        <SearchForm id="search-header-mobile" />
      </Container>
    </header>
  );
}

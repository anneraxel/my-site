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

/** Site header. Logo, tagline, phone and menu all come from the database. */
export async function Header() {
  const [branding, menu] = await Promise.all([getBranding(), getMenu("header")]);
  const { settings } = branding;
  const phone = settings.contact.phone;
  const phoneLink = telHref(phone);

  const phoneBlock = phoneLink ? (
    <a href={phoneLink} className="inline-flex items-center gap-2 font-bold hover:underline">
      <PhoneIcon size={16} />
      {phone}
    </a>
  ) : null;

  return (
    <>
      {/* Top bar (scrolls away) */}
      {(settings.tagline || phoneBlock) && (
        <div className="bg-primary text-sm text-on-primary">
          <Container className="flex min-h-10 items-center justify-center gap-6 py-2 text-center md:justify-between md:text-left">
            {/* On phones the phone number wins the space; without one, show the tagline. */}
            {settings.tagline && <p className={phoneBlock ? "hidden md:block" : undefined}>{settings.tagline}</p>}
            {phoneBlock}
          </Container>
        </div>
      )}

      {/* Main bar (stays at the top while scrolling) */}
      <header className="sticky top-0 z-40 border-b border-line bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
        <Container className="flex h-18 items-center gap-3 sm:gap-6 lg:h-22">
          <div className="lg:hidden">
            <MobileNav
              items={menu}
              search={<SearchForm id="search-mobile-menu" />}
              footer={phoneBlock && <div className="text-primary">{phoneBlock}</div>}
            />
          </div>

          <Logo branding={branding} height={44} />

          <SearchForm id="search-header" className="mx-auto hidden max-w-xl md:block" />

          <div className="ml-auto md:ml-0">
            <EnquiryButton />
          </div>
        </Container>

        <Container className="pb-3 md:hidden">
          <SearchForm id="search-header-mobile" />
        </Container>

        <div className="hidden lg:block">
          <MainNav items={menu} />
        </div>
      </header>
    </>
  );
}

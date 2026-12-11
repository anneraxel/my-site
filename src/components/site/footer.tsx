import Link from "next/link";
import { cacheLife } from "next/cache";
import { getBranding } from "@/lib/data/settings";
import { getMenu } from "@/lib/data/menus";
import { telHref, whatsappHref } from "@/lib/contact-links";
import { Container } from "@/components/ui/container";
import { ChatIcon, ClockIcon, MailIcon, PhoneIcon, PinIcon, SocialIcon } from "@/components/ui/icons";
import { Logo } from "./logo";

/** Site footer. Contact details, social links and link columns come from the database. */
export async function Footer() {
  const [branding, columns] = await Promise.all([getBranding(), getMenu("footer")]);
  const { settings } = branding;
  const { contact, social } = settings;

  const contactRows = [
    { icon: PhoneIcon, text: contact.phone, href: telHref(contact.phone) },
    { icon: ChatIcon, text: contact.whatsapp && `WhatsApp ${contact.whatsapp}`, href: whatsappHref(contact.whatsapp) },
    { icon: MailIcon, text: contact.email, href: contact.email ? `mailto:${contact.email}` : null },
    { icon: PinIcon, text: contact.address, href: contact.map_url || null },
    { icon: ClockIcon, text: contact.hours, href: null },
  ].filter((row) => row.text);

  const socialLinks = Object.entries(social).filter(([, url]) => url);

  return (
    <footer className="mt-auto bg-primary text-on-primary">
      <Container className="grid gap-12 py-14 md:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)] lg:gap-10">
        <div className="space-y-5">
          <Logo branding={branding} height={36} tone="light" />
          {settings.tagline && <p className="max-w-sm text-sm opacity-85">{settings.tagline}</p>}

          {contactRows.length > 0 && (
            <ul className="space-y-3 text-sm">
              {contactRows.map(({ icon: Icon, text, href }) => (
                <li key={text} className="flex items-start gap-3">
                  <Icon size={18} className="mt-0.5 shrink-0 text-secondary" />
                  {href ? (
                    <a
                      href={href}
                      className="whitespace-pre-line hover:underline"
                      {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      {text}
                    </a>
                  ) : (
                    <span className="whitespace-pre-line">{text}</span>
                  )}
                </li>
              ))}
            </ul>
          )}

          {socialLinks.length > 0 && (
            <ul className="flex gap-2">
              {socialLinks.map(([network, url]) => (
                <li key={network}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={network}
                    className="flex size-10 items-center justify-center rounded-full bg-on-primary/10 hover:bg-secondary hover:text-on-secondary"
                  >
                    <SocialIcon network={network} size={18} />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        {columns.map((column) => (
          <div key={column.id}>
            <h2 className="text-sm font-bold tracking-wider text-secondary uppercase">{column.label}</h2>
            <ul className="mt-4 space-y-2.5">
              {column.children.map((link) =>
                link.href ? (
                  <li key={link.id}>
                    <Link
                      href={link.href}
                      target={link.newTab ? "_blank" : undefined}
                      className="text-sm opacity-85 hover:underline hover:opacity-100"
                    >
                      {link.label}
                    </Link>
                  </li>
                ) : null,
              )}
            </ul>
          </div>
        ))}
      </Container>

      <div className="border-t border-on-primary/15">
        <Container className="py-5 text-xs opacity-75">
          © <CurrentYear /> {settings.site_name}. All rights reserved.
        </Container>
      </div>
    </footer>
  );
}

async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

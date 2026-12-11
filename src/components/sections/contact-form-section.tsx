import type { z } from "zod";
import type { contactFormProps } from "@/lib/validation/blocks";
import { getSiteSettings } from "@/lib/data/settings";
import { mapEmbedSrc, telHref, whatsappHref } from "@/lib/contact-links";
import { buttonClasses } from "@/components/ui/button";
import { ChatIcon, ClockIcon, MailIcon, PhoneIcon, PinIcon } from "@/components/ui/icons";
import { ContactForm } from "@/components/site/contact-form";

const panel = "rounded-[var(--radius-card)] border border-line bg-background p-5 shadow-sm shadow-black/5 sm:p-6";

/**
 * contact_form section: contact details, opening hours, address and a live
 * Google map (all from site settings) next to the "send us a message" form.
 */
export async function ContactFormSection({ props }: { props: z.infer<typeof contactFormProps> }) {
  const { contact, site_name } = await getSiteSettings();
  const phoneHref = telHref(contact.phone);
  const whatsapp = whatsappHref(contact.whatsapp);
  const hours = contact.hours
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf(":");
      return at > 0 ? { label: line.slice(0, at + 1), value: line.slice(at + 1).trim() } : { label: "", value: line };
    });
  const mapSrc = props.show_map && contact.address ? mapEmbedSrc(`${site_name}, ${contact.address}`) : null;
  const hasDirect = Boolean(contact.phone || whatsapp || contact.email);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <section aria-labelledby="contact-details-title" className={`${panel} space-y-8`}>
        {hasDirect && (
          <div>
            <h2 id="contact-details-title" className="font-heading text-xl font-bold text-foreground">
              {props.details_heading}
            </h2>
            <ul className="mt-4 space-y-3 text-foreground">
              {contact.phone && (
                <li className="flex items-center gap-3">
                  <PhoneIcon size={18} className="shrink-0 text-primary" aria-hidden="true" />
                  {phoneHref ? (
                    <a href={phoneHref} className="text-primary hover:underline">
                      {contact.phone}
                    </a>
                  ) : (
                    contact.phone
                  )}
                </li>
              )}
              {whatsapp && (
                <li>
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "sm")}>
                    <ChatIcon size={16} aria-hidden="true" />
                    WhatsApp Us
                  </a>
                </li>
              )}
              {contact.email && (
                <li className="flex items-center gap-3">
                  <MailIcon size={18} className="shrink-0 text-primary" aria-hidden="true" />
                  <a href={`mailto:${contact.email}`} className="text-primary hover:underline">
                    {contact.email}
                  </a>
                </li>
              )}
            </ul>
          </div>
        )}

        {hours.length > 0 && (
          <div>
            <h2 className="flex items-center gap-2 font-heading text-xl font-bold text-foreground">
              <ClockIcon size={22} className="text-primary" aria-hidden="true" />
              Opening Hours
            </h2>
            <ul className="mt-3 space-y-1 text-foreground">
              {hours.map((h, i) => (
                <li key={i}>
                  {h.label && <span>{h.label} </span>}
                  <strong>{h.value}</strong>
                </li>
              ))}
            </ul>
          </div>
        )}

        {contact.address && (
          <div>
            <h2 className="flex items-center gap-2 font-heading text-xl font-bold text-foreground">
              <PinIcon size={22} className="text-primary" aria-hidden="true" />
              Address
            </h2>
            <p className="mt-3">
              {contact.map_url ? (
                <a href={contact.map_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  {contact.address}
                </a>
              ) : (
                <span className="text-foreground">{contact.address}</span>
              )}
            </p>
            {props.address_note && (
              <p className="mt-3 inline-block rounded-[var(--radius-control)] bg-primary px-3 py-1.5 text-sm font-bold text-on-primary">
                {props.address_note}
              </p>
            )}
            {mapSrc && (
              <div className="mt-4 overflow-hidden rounded-[var(--radius-control)] border border-line">
                <iframe
                  src={mapSrc}
                  title={`Map showing ${site_name}`}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="block aspect-[4/3] w-full border-0"
                />
              </div>
            )}
            {contact.map_url && (
              <a
                href={contact.map_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block text-sm font-bold text-primary hover:underline"
              >
                Open in Google Maps →
              </a>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="contact-form-title" className={panel}>
        <h2 id="contact-form-title" className="font-heading text-xl font-bold text-foreground">
          {props.form_heading}
        </h2>
        {props.form_intro && <p className="mt-3 text-foreground">{props.form_intro}</p>}
        <div className="mt-5">
          <ContactForm />
        </div>
      </section>
    </div>
  );
}

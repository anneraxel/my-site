import { getSiteSettings } from "@/lib/data/settings";
import { mapSearchHref, parseHours, telHref, whatsappHref } from "@/lib/contact-links";
import { ContactDockClient } from "./contact-dock-client";

/**
 * Floating "Products / Contact" bar at the bottom right of every public page.
 * "Contact" opens a pop-up with call, WhatsApp, email, opening hours and address,
 * all taken from Site settings.
 */
export async function ContactDock() {
  const { contact } = await getSiteSettings();
  const data = {
    phone: contact.phone,
    phoneHref: telHref(contact.phone),
    whatsappHref: whatsappHref(contact.whatsapp),
    email: contact.email,
    hours: parseHours(contact.hours),
    address: contact.address,
    addressNote: contact.address_note,
    mapHref: contact.map_url || mapSearchHref(contact.address),
  };
  const hasContact = Boolean(data.phoneHref || data.whatsappHref || data.email || data.address);
  return <ContactDockClient {...data} hasContact={hasContact} />;
}

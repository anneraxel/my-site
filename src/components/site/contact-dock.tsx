import { getSiteSettings } from "@/lib/data/settings";
import { getMenu } from "@/lib/data/menus";
import { mapSearchHref, parseHours, telHref, whatsappHref } from "@/lib/contact-links";
import { ContactDockClient } from "./contact-dock-client";

/**
 * Floating "Products / Contact" bar at the bottom right of every public page.
 * "Products" opens a panel on the right with the catalogue (the "Homepage
 * sidebar" menu, edited in Admin → Menus & footer).
 * "Contact" opens a pop-up with call, WhatsApp, email, opening hours and address,
 * all taken from Site settings.
 */
export async function ContactDock() {
  const [{ contact }, catalogue] = await Promise.all([getSiteSettings(), getMenu("sidebar")]);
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
  return <ContactDockClient {...data} hasContact={hasContact} catalogue={catalogue} />;
}

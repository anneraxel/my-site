/** Builds tel: and WhatsApp links from phone numbers typed in settings. */

export function telHref(phone: string): string | null {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return cleaned.replace(/\D/g, "").length >= 6 ? `tel:${cleaned}` : null;
}

export function whatsappHref(number: string): string | null {
  const digits = number.replace(/\D/g, "");
  return digits.length >= 6 ? `https://wa.me/${digits}` : null;
}

/**
 * Address for an embedded Google map (no API key needed). Only the visitor's
 * browser talks to Google; the address comes from site settings.
 */
export function mapEmbedSrc(query: string): string | null {
  const q = query.trim();
  return q ? `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=16&output=embed` : null;
}

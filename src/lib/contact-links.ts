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

/** "Mon – Fri: 9am – 6pm" lines → [{ label: "Mon – Fri:", value: "9am – 6pm" }]. */
export function parseHours(hours: string): { label: string; value: string }[] {
  return hours
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf(":");
      return at > 0 ? { label: line.slice(0, at + 1), value: line.slice(at + 1).trim() } : { label: "", value: line };
    });
}

/** Google Maps link for an address (used when no map link is set). */
export function mapSearchHref(query: string): string | null {
  const q = query.trim();
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : null;
}

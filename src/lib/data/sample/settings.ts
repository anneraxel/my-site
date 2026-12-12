/**
 * SAMPLE DATA — the single row of public.site_settings.
 * Brand values Rachelle supplied: name VMOM, colours #00417B (navy) and
 * #FCD512 (yellow) with white and black, Poppins. Contact details: address, hours, map and phone from Google.
 * Everything else (tagline, SEO text) is placeholder copy to edit in the admin.
 */
import type { SiteSettingsRow } from "@/lib/types";
import { SAMPLE_TIME } from "./ids";
import { SAMPLE_LOGO_ID, sampleMediaId } from "./media";

export const sampleSiteSettings: SiteSettingsRow = {
  id: 1,
  data: {
    site_name: "VMOM",
    tagline: "Custom merch, stickers, gifts and packaging, made for your brand.",
    logo_media_id: SAMPLE_LOGO_ID,
    favicon_media_id: null,
    colors: {
      primary: "#00417B",
      secondary: "#FCD512",
      accent: "#FCD512",
      background: "#FFFFFF",
      text: "#000000",
    },
    fonts: { heading: "Poppins", body: "Poppins" }, // Rachelle switched from Avenir to Poppins (Dec 2026)
    contact: {
      email: "admin@vmom.sg", // Rachelle, Dec 2026
      phone: "+65 8189 2992",
      whatsapp: "+65 8189 2992",
      // From VMOM's Google Business Profile (Dec 2026). Rachelle confirmed the phone/WhatsApp may be published (Dec 2026).
      address: "Block 2 Defu South Street 1, #06-05 (Lift Lobby C), Singapore 533755",
      hours: "Mon – Fri: 9am – 6pm\nSaturday: 9am – 1pm\nSunday: Closed",
      map_url: "https://www.google.com/maps/place/VMOM+Pte+Ltd/data=!4m2!3m1!1s0x0:0xe6e4a0fbc6614408",
    },
    social: { facebook: "", instagram: "", tiktok: "", linkedin: "", youtube: "" },
    seo: {
      title_template: "%s | VMOM",
      // Suggested by Claude, Dec 2026 (Rachelle asked for a suggestion). Shown in Google when a page has no description of its own.
      default_description:
        "Custom T-shirts, polo shirts, stickers, corporate gifts and packaging in Singapore. Low minimum order and instant price quotes. Get a free quote today.",
      // Picture shown when a link is shared (WhatsApp, Facebook). Temporary: the premium box banner until a 1200 × 630 picture is made.
      og_image_media_id: sampleMediaId("banners/premium box.jpg"),
    },
    product_page: {
      image_note:
        "Colours on screen may look slightly different from the printed product (about ±10%). " +
        "Want to see and feel the real item first? Contact us to arrange a sample viewing.",
      info_note:
        "Prices shown are a starting guide. Your final quote depends on quantity, print method, " +
        "number of colours and deadline. Send us an enquiry and we will reply with an exact price.",
      // Confirmed by Rachelle (Dec 2026): delivery is S$30, charged on top of the product price.
      delivery_note: "Delivery: S$30 to 1 location in Singapore (not included in the price shown).",
      lead_time_note:
        "Lead time does not include:\n1. Time for us to prepare your artwork.\n2. Time for you to approve the artwork before we start production.",
    },
    // VMOM is GST-registered (confirmed by Rachelle, Dec 2026). Rate: 9%.
    tax: { enabled: true, label: "GST", rate: 9 },
    currency: "SGD",
  },
  published_at: SAMPLE_TIME,
  updated_by: null,
  updated_at: SAMPLE_TIME,
};

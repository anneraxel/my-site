/**
 * SAMPLE DATA — the single row of public.site_settings.
 * Brand values Rachelle supplied: name VMOM, colours #00417B (navy) and
 * #FCD512 (yellow) with white and black, Avenir. Contact details: address, hours and map from Google; no phone yet.
 * Everything else (tagline, SEO text) is placeholder copy to edit in the admin.
 */
import type { SiteSettingsRow } from "@/lib/types";
import { SAMPLE_TIME } from "./ids";
import { SAMPLE_LOGO_ID } from "./media";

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
    fonts: { heading: "Avenir", body: "Avenir" },
    contact: {
      email: "",
      phone: "",
      whatsapp: "",
      // From VMOM's Google Business Profile (Dec 2026). Phone left out until Rachelle confirms it may be published.
      address: "Block 2 Defu South Street 1, #06-05 (Lift Lobby C), Singapore 533755",
      hours: "Mon – Fri: 9am – 6pm\nSaturday: 9am – 1pm\nSunday: Closed",
      map_url: "https://www.google.com/maps/place/VMOM+Pte+Ltd/data=!4m2!3m1!1s0x0:0xe6e4a0fbc6614408",
    },
    social: { facebook: "", instagram: "", tiktok: "", linkedin: "", youtube: "" },
    seo: {
      title_template: "%s | VMOM",
      default_description:
        "Custom T-shirts, stickers, corporate gifts and packaging. Request a free quote from VMOM.",
      og_image_media_id: null,
    },
    product_page: {
      image_note:
        "Colours on screen may look slightly different from the printed product (about ±10%). " +
        "Want to see and feel the real item first? Contact us to arrange a sample viewing.",
      info_note:
        "Prices shown are a starting guide. Your final quote depends on quantity, print method, " +
        "number of colours and deadline. Send us an enquiry and we will reply with an exact price.",
      // PLACEHOLDER: confirm with the business before going live.
      delivery_note: "Price includes FREE delivery to 1 standard location in Singapore.",
      lead_time_note:
        "Lead time does not include:\n1. Time for us to prepare your artwork.\n2. Time for you to approve the artwork before we start production.",
    },
    // PLACEHOLDER: only show GST if VMOM is GST-registered. Confirm before going live.
    tax: { enabled: true, label: "GST", rate: 9 },
    currency: "SGD",
  },
  published_at: SAMPLE_TIME,
  updated_by: null,
  updated_at: SAMPLE_TIME,
};

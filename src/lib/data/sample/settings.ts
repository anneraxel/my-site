/**
 * SAMPLE DATA — the single row of public.site_settings.
 * Brand values Rachelle supplied: name VMOM, colours #00417B (navy) and
 * #FCD512 (yellow) with white and black, Arial. Contact details: none yet.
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
    fonts: { heading: "Arial", body: "Arial" },
    contact: {
      email: "",
      phone: "",
      whatsapp: "",
      address: "",
      hours: "",
      map_url: "",
    },
    social: { facebook: "", instagram: "", tiktok: "", linkedin: "", youtube: "" },
    seo: {
      title_template: "%s | VMOM",
      default_description:
        "Custom T-shirts, stickers, corporate gifts and packaging. Request a free quote from VMOM.",
      og_image_media_id: null,
    },
    currency: "SGD",
  },
  published_at: SAMPLE_TIME,
  updated_by: null,
  updated_at: SAMPLE_TIME,
};

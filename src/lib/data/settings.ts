import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { siteSettingsSchema, type SiteSettings } from "@/lib/validation/settings";
import { sampleSiteSettings } from "./sample";
import { CACHE_TAGS } from "./cache-tags";
import { getMediaById, type ImageData } from "./media";

/**
 * Published site settings (never the draft table).
 * Invalid or missing values fall back to safe defaults.
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.settings);
  // Phase 4: select data from public.site_settings where id = 1
  return siteSettingsSchema.parse(sampleSiteSettings.data);
}

export interface Branding {
  settings: SiteSettings;
  logo: ImageData | null;
}

export async function getBranding(): Promise<Branding> {
  const settings = await getSiteSettings();
  const logo = await getMediaById(settings.logo_media_id);
  return { settings, logo };
}

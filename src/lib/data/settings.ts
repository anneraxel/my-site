import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { siteSettingsSchema, type SiteSettings } from "@/lib/validation/settings";
import { CACHE_TAGS } from "./cache-tags";
import { getPublicData } from "./source";
import { getMediaById, type ImageData } from "./media";

/**
 * Published site settings (never the draft table).
 * Invalid or missing values fall back to safe defaults.
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.settings);
  const row = (await getPublicData()).settings;
  return siteSettingsSchema.parse(row?.data ?? {});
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

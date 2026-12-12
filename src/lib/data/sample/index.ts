/**
 * SAMPLE DATA — the in-memory stand-in for the database used in Phase 2.
 *
 * Only files inside src/lib/data may import from here. In Phase 4 the
 * functions in src/lib/data switch to Supabase queries that return the same
 * row shapes, and this folder becomes the source for supabase/seed.sql.
 */
export { sampleMedia } from "./media";
export { sampleSiteSettings } from "./settings";
export { sampleCategories, sampleTags } from "./catalog";
export { samplePages } from "./pages";
export { sampleMenus, sampleMenuItems } from "./menus";
export {
  sampleProducts,
  sampleProductCategories,
  sampleProductTags,
  sampleProductImages,
  sampleProductSpecs,
  sampleProductPriceOptions,
} from "./products";
export { sampleRedirects } from "./redirects";
export { sampleProfiles, sampleEnquiries, sampleEnquiryItems, sampleActivity } from "./team";

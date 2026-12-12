/**
 * SAMPLE DATA — rows for public.redirects.
 * One example so the admin list is not empty. Redirects are applied to the
 * public site in Phase 4; until then this one does nothing.
 */
import type { RedirectRow } from "@/lib/types";
import { sampleId, SAMPLE_TIME } from "./ids";

export const sampleRedirects: RedirectRow[] = [
  { id: sampleId("f3", 1), from_path: "/shop", to_path: "/products", status_code: 301, created_at: SAMPLE_TIME, updated_at: SAMPLE_TIME },
];

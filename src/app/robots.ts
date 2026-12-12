import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site-url";

/** /robots.txt: tells search engines what to skip and where the sitemap is. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Personal or internal pages with nothing useful for search results.
      disallow: ["/enquiry", "/search", "/api/", "/admin"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}

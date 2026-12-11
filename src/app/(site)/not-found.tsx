import type { Metadata } from "next";
import { NotFoundContent } from "@/components/site/not-found-content";

export const metadata: Metadata = { title: "Page not found" };

/** Shown when a page in the public site calls notFound() (e.g. an unknown product). */
export default function SiteNotFound() {
  return <NotFoundContent />;
}

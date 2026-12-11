import { SiteShell } from "@/components/site/site-shell";

/** Layout for every public page: header, page content, footer. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return <SiteShell>{children}</SiteShell>;
}

import type { ReactNode } from "react";
import { Header } from "./header";
import { Footer } from "./footer";
import { ContactDock } from "./contact-dock";

/** Frame for every public page: skip link, header, page content, footer, floating Products / Contact bar. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-secondary px-5 py-3 font-bold text-on-secondary focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Header />
      <main id="main" className="flex-1 bg-surface">
        {children}
      </main>
      <Footer />
      {/* Room under the footer so the floating Products / Contact bar never covers it. */}
      <div aria-hidden="true" className="h-20 bg-primary print:hidden" />
      <ContactDock />
    </>
  );
}

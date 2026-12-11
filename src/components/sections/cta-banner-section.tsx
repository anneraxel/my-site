import Link from "next/link";
import type { z } from "zod";
import type { ctaBannerProps } from "@/lib/validation/blocks";
import { getSiteSettings } from "@/lib/data/settings";
import { whatsappHref } from "@/lib/contact-links";
import { buttonClasses } from "@/components/ui/button";
import { ChatIcon } from "@/components/ui/icons";

/** cta_banner section: navy box with a heading, short text and up to three buttons. */
export async function CtaBannerSection({ props }: { props: z.infer<typeof ctaBannerProps> }) {
  const settings = await getSiteSettings();
  const whatsapp = props.show_whatsapp && settings.contact.whatsapp ? whatsappHref(settings.contact.whatsapp) : null;

  return (
    <section className="rounded-[var(--radius-card)] bg-primary px-6 py-10 text-center text-on-primary sm:px-10 sm:py-12">
      <h2 className="font-heading text-2xl font-black sm:text-3xl">{props.heading}</h2>
      {props.text && <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed opacity-90 sm:text-base">{props.text}</p>}
      {(props.buttons.length > 0 || whatsapp) && (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {props.buttons.map((button) => {
            const external = !button.href.startsWith("/");
            const classes =
              button.style === "solid"
                ? buttonClasses("secondary", "md")
                : buttonClasses("outline", "md", "!border-on-primary !text-on-primary hover:!bg-white/10");
            return external ? (
              <a key={button.label} href={button.href} className={classes} rel="noopener noreferrer">
                {button.label}
              </a>
            ) : (
              <Link key={button.label} href={button.href} className={classes}>
                {button.label}
              </Link>
            );
          })}
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses("outline", "md", "!border-on-primary !text-on-primary hover:!bg-white/10")}
            >
              <ChatIcon size={16} />
              WhatsApp us
            </a>
          )}
        </div>
      )}
    </section>
  );
}

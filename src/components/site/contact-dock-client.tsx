"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";
import type { NavItem } from "@/lib/data/menus";
import { ProductsDrawer } from "./products-drawer";
import { ChatIcon, ChevronRightIcon, ClockIcon, CloseIcon, MailIcon, NavIcon, PhoneIcon, PinIcon } from "@/components/ui/icons";

interface Props {
  phone: string;
  phoneHref: string | null;
  whatsappHref: string | null;
  email: string;
  hours: { label: string; value: string }[];
  address: string;
  addressNote: string;
  mapHref: string | null;
  hasContact: boolean;
  catalogue: NavItem[];
}

function ContactRow({
  href,
  external,
  tone,
  icon,
  label,
  value,
}: {
  href: string;
  external?: boolean;
  tone: "primary" | "whatsapp" | "neutral";
  icon: ReactNode;
  label: string;
  value: string;
}) {
  const tones = {
    primary: { row: "border-primary/15 bg-primary-soft hover:border-primary/40", tile: "bg-primary text-on-primary", label: "text-primary" },
    whatsapp: { row: "border-emerald-200 bg-emerald-50 hover:border-emerald-400", tile: "bg-emerald-600 text-white", label: "text-emerald-800" },
    neutral: { row: "border-line bg-surface hover:border-primary/40", tile: "bg-foreground/70 text-white", label: "text-muted" },
  }[tone];
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`flex items-center gap-3 rounded-[var(--radius-card)] border px-4 py-3 transition-colors ${tones.row}`}
    >
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-control)] ${tones.tile}`} aria-hidden="true">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-xs font-bold ${tones.label}`}>{label}</span>
        <span className="block truncate font-bold text-foreground">{value}</span>
      </span>
      <ChevronRightIcon className="size-4 shrink-0 text-muted" aria-hidden />
    </a>
  );
}

export function ContactDockClient(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const open = () => dialog.current?.showModal();
  const close = () => dialog.current?.close();
  const drawer = useRef<HTMLDialogElement>(null);
  const hasCatalogue = props.catalogue.some((g) => g.children.length > 0);

  const item = "flex min-w-20 flex-col items-center justify-center gap-0.5 px-4 py-2 text-xs font-bold hover:bg-white/10 focus-visible:bg-white/10";

  return (
    <>
      <nav
        aria-label="Quick links"
        className="fixed right-3 bottom-3 z-40 flex divide-x divide-white/20 overflow-hidden rounded-full bg-primary text-on-primary shadow-lg shadow-black/20 print:hidden sm:right-5 sm:bottom-5"
      >
        {hasCatalogue ? (
          <button type="button" onClick={() => drawer.current?.showModal()} aria-haspopup="dialog" className={item}>
            <NavIcon icon="bag" className="size-5" aria-hidden />
            Products
          </button>
        ) : (
          <Link href="/products" className={item}>
            <NavIcon icon="bag" className="size-5" aria-hidden />
            Products
          </Link>
        )}
        {props.hasContact && (
          <button type="button" onClick={open} aria-haspopup="dialog" className={item}>
            <PhoneIcon className="size-5" aria-hidden />
            Contact
          </button>
        )}
      </nav>

      {hasCatalogue && <ProductsDrawer ref={drawer} items={props.catalogue} onClose={() => drawer.current?.close()} />}

      {props.hasContact && (
        <dialog
          ref={dialog}
          aria-labelledby="contact-dock-title"
          // Clicking the dimmed area outside the box closes it.
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
          className="m-auto max-h-[calc(100dvh-2rem)] w-[min(26rem,calc(100vw-2rem))] overflow-y-auto rounded-[calc(var(--radius-card)*1.5)] border-0 bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/45"
        >
          <div className="space-y-3 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="contact-dock-title" className="font-heading text-xl font-bold">
                  Contact us
                </h2>
                <p className="text-sm text-muted">We&apos;re here to help. Get in touch.</p>
              </div>
              <button
                type="button"
                onClick={close}
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-foreground hover:bg-line"
                aria-label="Close"
              >
                <CloseIcon className="size-5" aria-hidden />
              </button>
            </div>

            {props.phoneHref && <ContactRow href={props.phoneHref} tone="primary" icon={<PhoneIcon className="size-5" />} label="Call us" value={props.phone} />}
            {props.whatsappHref && (
              <ContactRow href={props.whatsappHref} external tone="whatsapp" icon={<ChatIcon className="size-5" />} label="Message" value="WhatsApp us" />
            )}
            {props.email && <ContactRow href={`mailto:${props.email}`} tone="neutral" icon={<MailIcon className="size-5" />} label="Email" value={props.email} />}

            {(props.hours.length > 0 || props.address) && (
              <div className="space-y-4 rounded-[var(--radius-card)] border border-line p-4">
                {props.hours.length > 0 && (
                  <div>
                    <h3 className="flex items-center gap-2 font-bold">
                      <ClockIcon className="size-5 text-primary" aria-hidden />
                      Opening hours
                    </h3>
                    <dl className="mt-2 space-y-1 text-sm">
                      {props.hours.map((h, i) => (
                        <div key={i} className="flex justify-between gap-4">
                          <dt className="text-muted">{h.label.replace(/:$/, "")}</dt>
                          <dd className={`text-right font-bold ${/closed/i.test(h.value) ? "text-muted" : "text-foreground"}`}>{h.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
                {props.address && (
                  <div className={props.hours.length > 0 ? "border-t border-line pt-4" : ""}>
                    <h3 className="flex flex-wrap items-center gap-2 font-bold">
                      <PinIcon className="size-5 text-primary" aria-hidden />
                      Address
                      {props.addressNote && (
                        <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-900">{props.addressNote}</span>
                      )}
                    </h3>
                    <div className="mt-2 flex items-center gap-3 rounded-[var(--radius-control)] bg-surface px-3 py-2.5">
                      <p className="min-w-0 flex-1 text-sm font-bold text-foreground">{props.address}</p>
                      {props.mapHref && (
                        <a href={props.mapHref} target="_blank" rel="noopener noreferrer" className="shrink-0 text-sm font-bold text-primary hover:underline">
                          Map ↗<span className="sr-only"> (opens Google Maps)</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </dialog>
      )}
    </>
  );
}

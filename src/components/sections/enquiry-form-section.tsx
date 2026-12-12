import type { z } from "zod";
import type { enquiryFormProps } from "@/lib/validation/blocks";
import { QuoteRequestForm } from "@/components/site/quote-request-form";

/** enquiry_form section: a "get a quote" form for visitors who have not picked products yet. */
export function EnquiryFormSection({ props }: { props: z.infer<typeof enquiryFormProps> }) {
  return (
    <section
      aria-labelledby={props.heading ? "quote-form-title" : undefined}
      aria-label={props.heading ? undefined : "Get a quote"}
      className="rounded-[var(--radius-card)] border border-line bg-background p-5 shadow-sm shadow-black/5 sm:p-8"
    >
      {props.heading && (
        <h2 id="quote-form-title" className="font-heading text-xl font-bold text-foreground sm:text-2xl">
          {props.heading}
        </h2>
      )}
      {props.intro && <p className="mt-2 max-w-3xl text-muted">{props.intro}</p>}
      <div className={props.heading || props.intro ? "mt-5" : ""}>
        <QuoteRequestForm submitLabel={props.submit_label} askCompany={props.ask_company} askQuantity={props.ask_quantity} />
      </div>
    </section>
  );
}

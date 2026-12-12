import type { z } from "zod";
import type { faqProps } from "@/lib/validation/blocks";
import { sanitizeRichText } from "@/lib/sanitize";
import { ChevronDownIcon } from "@/components/ui/icons";

/**
 * faq section: questions that open and close to show the answer.
 * Uses the browser's built-in <details> so it works with mouse, keyboard,
 * touch and screen readers, even before JavaScript loads.
 */
export function FaqSection({ props }: { props: z.infer<typeof faqProps> }) {
  return (
    <section aria-label={props.heading || "Frequently asked questions"}>
      {props.heading && (
        <h2 className="mb-4 font-heading text-xl font-bold text-foreground sm:text-2xl">{props.heading}</h2>
      )}
      <div className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-background shadow-sm shadow-black/5">
        {props.items.map((item, i) => (
          <details key={`${item.question}-${i}`} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-heading font-bold text-foreground hover:bg-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
              <span>{item.question}</span>
              <ChevronDownIcon
                className="size-5 shrink-0 text-primary transition-transform group-open:rotate-180 motion-reduce:transition-none"
                aria-hidden
              />
            </summary>
            <div
              className="rich-text px-5 pb-5 text-sm text-foreground sm:text-base"
              dangerouslySetInnerHTML={{ __html: sanitizeRichText(item.answer_html) }}
            />
          </details>
        ))}
      </div>
    </section>
  );
}

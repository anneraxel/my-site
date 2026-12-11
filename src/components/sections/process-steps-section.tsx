import type { z } from "zod";
import type { processStepsProps } from "@/lib/validation/blocks";
import { sanitizeRichText } from "@/lib/sanitize";

/** process_steps section: numbered steps side by side ("Step 1 - Enquiry" …). */
export function ProcessStepsSection({ props }: { props: z.infer<typeof processStepsProps> }) {
  const columns =
    props.steps.length >= 4 ? "lg:grid-cols-4" : props.steps.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2";

  return (
    <section aria-label={props.heading || "Steps"}>
      {props.heading && (
        <h2 className="mb-4 font-heading text-xl font-black text-foreground sm:text-2xl">{props.heading}</h2>
      )}
      <ol className={`grid gap-4 sm:grid-cols-2 ${columns}`}>
        {props.steps.map((step, i) => (
          <li
            key={`${step.title}-${i}`}
            className="rounded-[var(--radius-card)] border border-line border-t-4 border-t-secondary bg-background p-5 shadow-sm shadow-black/5"
          >
            <h3 className="font-heading text-lg font-black text-foreground">
              <span className="text-primary">Step {i + 1}</span> - {step.title}
            </h3>
            <div
              className="rich-text mt-3 text-sm text-foreground"
              dangerouslySetInnerHTML={{ __html: sanitizeRichText(step.html) }}
            />
          </li>
        ))}
      </ol>
    </section>
  );
}

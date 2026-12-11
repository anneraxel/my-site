import type { z } from "zod";
import type { richTextProps } from "@/lib/validation/blocks";
import { sanitizeRichText } from "@/lib/sanitize";

/**
 * rich_text section: optional heading + formatted text.
 * style "callout" shows the text in a tinted box with a navy left edge.
 * The first section on a page uses <h1> for its heading.
 */
export function RichTextSection({
  props,
  isFirst,
}: {
  props: z.infer<typeof richTextProps>;
  isFirst: boolean;
}) {
  const Heading = isFirst ? "h1" : "h2";
  const html = sanitizeRichText(props.html);

  return (
    <section>
      {props.heading && (
        <Heading
          className={`font-heading font-black text-foreground ${isFirst ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"}`}
        >
          {props.heading}
        </Heading>
      )}
      {html &&
        (props.style === "callout" ? (
          <div
            className="rich-text mt-4 rounded-r-[var(--radius-control)] border-l-4 border-primary bg-primary-soft px-5 py-4 text-sm text-foreground sm:text-base"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <div className="rich-text mt-3 text-foreground" dangerouslySetInnerHTML={{ __html: html }} />
        ))}
    </section>
  );
}

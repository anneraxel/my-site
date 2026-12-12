import "server-only";
import sanitizeHtml from "sanitize-html";

/**
 * Cleans rich-text HTML so only safe formatting survives
 * (no scripts, no inline event handlers, no styles, no iframes).
 * Used before rendering; the admin will also use it before saving.
 */
export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "p", "br", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li",
      "h2", "h3", "h4", "blockquote", "hr", "span",
    ],
    allowedAttributes: { a: ["href", "target", "rel"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href ?? "#";
        const external = /^https?:\/\//.test(href);
        const safe: Record<string, string> = external
          ? { href, target: "_blank", rel: "noopener noreferrer" }
          : { href };
        return { tagName, attribs: safe };
      },
    },
  });
}

/** Cleans every formatted-text field inside one page section's settings. */
export function sanitizeSectionProps(type: string, props: Record<string, unknown>): Record<string, unknown> {
  const clean = (v: unknown) => (typeof v === "string" ? sanitizeRichText(v) : v);
  const cleanList = (list: unknown, key: string) =>
    Array.isArray(list) ? list.map((item) => (item && typeof item === "object" ? { ...item, [key]: clean((item as Record<string, unknown>)[key]) } : item)) : list;
  switch (type) {
    case "rich_text":
    case "image_text":
      return { ...props, html: clean(props.html) };
    case "process_steps":
      return { ...props, steps: cleanList(props.steps, "html") };
    case "faq":
      return { ...props, items: cleanList(props.items, "answer_html") };
    default:
      return props;
  }
}

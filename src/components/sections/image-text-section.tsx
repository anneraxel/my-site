import Image from "next/image";
import Link from "next/link";
import type { z } from "zod";
import type { imageTextProps } from "@/lib/validation/blocks";
import { getMediaById } from "@/lib/data/media";
import { sanitizeRichText } from "@/lib/sanitize";
import { buttonClasses } from "@/components/ui/button";

/**
 * image_text section: a picture beside formatted text and an optional button.
 * On phones the picture sits above the text.
 */
export async function ImageTextSection({ props }: { props: z.infer<typeof imageTextProps> }) {
  const image = await getMediaById(props.image_id);
  const html = sanitizeRichText(props.html);
  const external = /^https:\/\//.test(props.button_link);

  return (
    <section className="grid items-center gap-6 md:grid-cols-2 md:gap-10">
      {image && (
        <div className={props.image_side === "right" ? "md:order-2" : ""}>
          <Image
            src={image.src}
            alt={props.alt || image.alt}
            width={image.width ?? 800}
            height={image.height ?? 600}
            unoptimized={image.isSvg}
            sizes="(min-width: 768px) 50vw, 100vw"
            className="mx-auto h-auto max-h-96 w-auto max-w-full rounded-[var(--radius-card)] object-contain"
          />
        </div>
      )}
      <div>
        {props.heading && <h2 className="font-heading text-xl font-bold text-foreground sm:text-2xl">{props.heading}</h2>}
        {html && <div className="rich-text mt-3 text-foreground" dangerouslySetInnerHTML={{ __html: html }} />}
        {props.button_label && props.button_link && (
          <Link
            href={props.button_link}
            className={buttonClasses("primary", "lg", "mt-5")}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {props.button_label}
          </Link>
        )}
      </div>
    </section>
  );
}

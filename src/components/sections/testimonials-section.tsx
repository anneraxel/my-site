import Image from "next/image";
import type { z } from "zod";
import type { testimonialsProps } from "@/lib/validation/blocks";
import { getMediaById } from "@/lib/data/media";
import { getSiteSettings } from "@/lib/data/settings";
import { StarRating } from "@/components/ui/star-rating";

/**
 * testimonials section: an overall score box (e.g. the Google rating) and
 * customer review cards with stars, text and the business's reply.
 * Reviews are entered by editors; copy them exactly as the customer wrote them.
 */
export async function TestimonialsSection({ props }: { props: z.infer<typeof testimonialsProps> }) {
  const [settings, avatars] = await Promise.all([
    getSiteSettings(),
    Promise.all(props.items.map((item) => getMediaById(item.avatar_id))),
  ]);
  const { summary } = props;
  if (props.items.length === 0 && summary.review_count === 0) return null;

  const countText = `${summary.review_count.toLocaleString("en-SG")} review${summary.review_count === 1 ? "" : "s"}${
    summary.source_label ? ` on ${summary.source_label}` : ""
  }`;

  return (
    <section aria-label={props.heading || "Customer reviews"} className="space-y-4">
      {props.heading && <h2 className="font-heading text-xl font-black text-foreground sm:text-2xl">{props.heading}</h2>}

      {summary.review_count > 0 && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[var(--radius-card)] border border-line bg-background p-5 shadow-sm shadow-black/5">
          <div>
            {summary.name && <p className="font-bold text-foreground">{summary.name}</p>}
            <p className="mt-1 flex items-center gap-2">
              <span className="text-3xl font-black text-foreground">{summary.rating.toFixed(1)}</span>
              <StarRating rating={summary.rating} size={20} />
            </p>
          </div>
          {summary.link ? (
            <a
              href={summary.link}
              target={summary.link.startsWith("/") ? undefined : "_blank"}
              rel={summary.link.startsWith("/") ? undefined : "noopener noreferrer"}
              className="rounded-full border border-line px-4 py-2 text-sm font-bold text-primary hover:bg-primary-soft"
            >
              {countText}
            </a>
          ) : (
            <span className="rounded-full border border-line px-4 py-2 text-sm text-muted">{countText}</span>
          )}
        </div>
      )}

      {props.items.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2">
          {props.items.map((review, i) => {
            const avatar = avatars[i];
            return (
              <li
                key={`${review.name}-${i}`}
                className="flex flex-col rounded-[var(--radius-card)] border border-line bg-background p-5 shadow-sm shadow-black/5"
              >
                <div className="flex items-center gap-3">
                  {avatar ? (
                    <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-surface">
                      <Image src={avatar.src} alt="" fill sizes="40px" unoptimized={avatar.isSvg} className="object-cover" />
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-on-primary"
                    >
                      {review.name.trim().charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-bold text-foreground">{review.name}</p>
                    {review.date_label && <p className="text-xs text-muted">{review.date_label}</p>}
                  </div>
                </div>
                <div className="mt-3">
                  <StarRating rating={review.rating} />
                </div>
                {review.text && (
                  <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-foreground">{review.text}</p>
                )}
                {review.reply && (
                  <div className="mt-4 border-l-4 border-primary bg-primary-soft px-4 py-3 text-sm">
                    <p className="font-bold text-foreground">Reply from {settings.site_name}</p>
                    <p className="mt-1 leading-relaxed whitespace-pre-line text-foreground">{review.reply}</p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

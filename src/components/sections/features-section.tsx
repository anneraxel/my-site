import type { z } from "zod";
import type { featuresProps } from "@/lib/validation/blocks";
import { isNavIconName, NavIcon } from "@/components/ui/icons";

/** features section: "Why choose us" cards, each with an icon, a title and a sentence. */
export function FeaturesSection({ props }: { props: z.infer<typeof featuresProps> }) {
  const columns = props.items.length % 3 === 0 ? "lg:grid-cols-3" : "lg:grid-cols-4";

  return (
    <section aria-label={props.heading || "Why choose us"}>
      {props.heading && (
        <h2 className="font-heading text-xl font-bold text-foreground sm:text-2xl">{props.heading}</h2>
      )}
      {props.intro && <p className="mt-2 max-w-3xl text-muted">{props.intro}</p>}
      <ul className={`grid gap-4 sm:grid-cols-2 ${columns} ${props.heading || props.intro ? "mt-4" : ""}`}>
        {props.items.map((item, i) => (
          <li
            key={`${item.title}-${i}`}
            className="rounded-[var(--radius-card)] border border-line bg-background p-5 shadow-sm shadow-black/5"
          >
            {isNavIconName(item.icon) && (
              <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-secondary text-primary">
                <NavIcon icon={item.icon} className="size-5" aria-hidden />
              </span>
            )}
            <h3 className="font-heading text-lg font-bold text-foreground">{item.title}</h3>
            {item.text && <p className="mt-1.5 text-sm text-muted">{item.text}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

import Link from "next/link";
import { Container } from "@/components/ui/container";

export interface Crumb {
  label: string;
  href?: string;
}

/** Grey strip under the header: Home » Products » Current page. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <div className="border-b border-line bg-primary-soft">
      <Container>
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-x-1.5 py-3 text-sm">
            {items.map((crumb, i) => {
              const last = i === items.length - 1;
              return (
                <li key={`${crumb.label}-${i}`} className="flex items-center gap-1.5">
                  {crumb.href && !last ? (
                    <Link href={crumb.href} className="text-primary hover:underline">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span aria-current={last ? "page" : undefined} className="text-foreground">
                      {crumb.label}
                    </span>
                  )}
                  {!last && (
                    <span aria-hidden="true" className="text-muted">
                      »
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </Container>
    </div>
  );
}

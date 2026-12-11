import type { ComponentPropsWithoutRef } from "react";

/** White rounded panel used for page sections on grey backgrounds. */
export function SectionCard({ className = "", ...props }: ComponentPropsWithoutRef<"section">) {
  return (
    <section
      className={`rounded-[var(--radius-card)] border border-line bg-background p-4 shadow-sm shadow-black/5 sm:p-6 ${className}`}
      {...props}
    />
  );
}

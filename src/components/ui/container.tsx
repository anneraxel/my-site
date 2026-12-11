import type { ComponentPropsWithoutRef } from "react";

/** Centred page-width wrapper with consistent side padding. */
export function Container({ className = "", ...props }: ComponentPropsWithoutRef<"div">) {
  return <div className={`mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`} {...props} />;
}

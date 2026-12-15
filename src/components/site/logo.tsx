import Image from "next/image";
import Link from "next/link";
import type { Branding } from "@/lib/data/settings";

/**
 * Logo + site name, both from site settings.
 * `tone="light"` is for dark backgrounds (the footer): the logo is shown all
 * in white. This needs a logo picture with a see-through background.
 */
export function Logo({
  branding,
  height = 40,
  tone = "default",
  showName = true,
}: {
  branding: Branding;
  height?: number;
  tone?: "default" | "light";
  showName?: boolean;
}) {
  const { settings, logo } = branding;
  const ratio = logo?.width && logo?.height ? logo.width / logo.height : 1;
  const width = Math.round(height * ratio);

  return (
    <Link
      href="/"
      className="inline-flex shrink-0 items-center gap-3"
      aria-label={`${settings.site_name} home`}
    >
      {logo && (
        <span>
          <Image
            src={logo.src}
            alt=""
            width={width}
            height={height}
            unoptimized={logo.isSvg}
            priority
            style={{ height, width: "auto", ...(tone === "light" ? { filter: "brightness(0) invert(1)" } : {}) }}
          />
        </span>
      )}
      {showName && (
        <span
          className={`font-heading text-2xl font-bold tracking-tight ${
            tone === "light" ? "text-on-primary" : "text-primary"
          }`}
        >
          {settings.site_name}
        </span>
      )}
    </Link>
  );
}

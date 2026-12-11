import Image from "next/image";
import Link from "next/link";
import type { Branding } from "@/lib/data/settings";

/**
 * Logo + site name, both from site settings.
 * `tone="light"` is for dark backgrounds: the logo sits on a white tile so
 * the navy part stays visible whatever the background colour is.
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
        <span className={tone === "light" ? "rounded-xl bg-white p-2" : undefined}>
          <Image
            src={logo.src}
            alt=""
            width={width}
            height={height}
            unoptimized={logo.isSvg}
            priority
            style={{ height, width: "auto" }}
          />
        </span>
      )}
      {showName && (
        <span
          className={`font-heading text-2xl font-black tracking-tight ${
            tone === "light" ? "text-on-primary" : "text-primary"
          }`}
        >
          {settings.site_name}
        </span>
      )}
    </Link>
  );
}

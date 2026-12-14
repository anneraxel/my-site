import type { NextConfig } from "next";

// Pictures are served from the Supabase "media" storage bucket.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseUrl
      ? [{ protocol: "https", hostname: supabaseUrl.hostname, pathname: "/storage/v1/object/public/media/**" }]
      : [],
  },
  experimental: {
    // The picture optimiser downloads each photo from Supabase before resizing it.
    // The default 7-second wait was too short when many pictures load at once
    // (e.g. right after a restart), which left blank thumbnails.
    imgOptTimeoutInSeconds: 20,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

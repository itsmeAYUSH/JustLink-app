import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The metadata scraper is a plain Node.js package (undici + cheerio).
  // Load it from node_modules at runtime instead of bundling it.
  serverExternalPackages: ["@justlink/metadata"],
  experimental: {
    serverActions: {
      // Browser bookmark exports can be a few MB (default limit is 1 MB).
      bodySizeLimit: "8mb",
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // No other site may show JustLink in a frame, where it could hide it under its own
          // buttons and trick clicks (clickjacking). Both headers, for older browsers too.
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          // Files are only ever treated as the type they're sent as.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Other sites see only this site's address as the referrer, never the page (a folder or link id).
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;

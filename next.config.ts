import type { NextConfig } from "next";
import { sharedPageRewrites } from "./lib/sharedPages.ts";

const legacyProficiencyRedirects = [
  { source: "/hsk1", destination: "/resources?levelSystem=HSK&level=HSK1", permanent: false },
  { source: "/hsk2", destination: "/resources?levelSystem=HSK&level=HSK2", permanent: false },
  { source: "/hsk3", destination: "/resources?levelSystem=HSK&level=HSK3", permanent: false },
  { source: "/hsk4", destination: "/resources?levelSystem=HSK&level=HSK4", permanent: false },
  { source: "/hsk5", destination: "/resources?levelSystem=HSK&level=HSK5", permanent: false },
  { source: "/hsk6", destination: "/resources?levelSystem=HSK&level=HSK6", permanent: false },
] as const;

// Other sites must not show our pages inside theirs, where a click could be stolen.
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [...legacyProficiencyRedirects];
  },
  async rewrites() {
    return { beforeFiles: sharedPageRewrites(), afterFiles: [], fallback: [] };
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/preview/vocabulary",
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0" },
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
    ];
  },
};

export default nextConfig;

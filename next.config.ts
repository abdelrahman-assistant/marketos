import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    // Keep prefetched/visited dynamic pages for 30s so sidebar clicks are instant.
    staleTimes: { dynamic: 30, static: 180 },
  },
  outputFileTracingRoot: process.cwd(),
  images: {
    loaderFile: './src/lib/image-loader.ts',
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      // Custom loader passes non-Cloudinary URLs through untouched, so this
      // wildcard never proxies arbitrary hosts through the optimizer.
      { protocol: "https", hostname: "**" },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

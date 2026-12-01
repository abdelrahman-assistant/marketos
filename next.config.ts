import type { NextConfig } from "next";

const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' https: wss:",
  "frame-src 'self' https:",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https:",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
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
  poweredByHeader: false,
  experimental: {
    // Keep prefetched/visited dynamic pages for 30s so sidebar clicks are instant.
    staleTimes: { dynamic: 30, static: 180 },
    // Middleware truncates request bodies at 10MB by default. MCP upload_media
    // carries images as base64 (~4/3 inflation), so a 10MB image is a ~14MB
    // request; give it room up to the transport's own 20MB cap.
    middlewareClientMaxBodySize: "20mb",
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
  async rewrites() {
    return [
      // MCP discovery documents live at the root by spec, but the handlers sit
      // under /api (dot-folders are not routable in the app directory).
      {
        source: "/.well-known/oauth-protected-resource",
        destination: "/api/mcp-metadata/protected-resource",
      },
      {
        source: "/.well-known/oauth-authorization-server",
        destination: "/api/mcp-metadata/authorization-server",
      },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

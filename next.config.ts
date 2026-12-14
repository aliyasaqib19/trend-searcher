import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Content-Security-Policy-Report-Only",
            value: [
              "default-src 'self'",
              "script-src 'self' https://static.cloudflareinsights.com",
              "style-src 'self'",
              "img-src 'self' data: blob: https://upload.wikimedia.org https://thumb.wikimedia.org",
              "media-src 'self' https://upload.wikimedia.org",
              "font-src 'self'",
              "connect-src 'self' https://cloudflareinsights.com",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;

// Makes Cloudflare bindings (DB, rate limiters) and .dev.vars secrets available to `next dev`.
initOpenNextCloudflareForDev();

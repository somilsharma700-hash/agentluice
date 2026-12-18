import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  // Ship seeded template DB with server bundle for preview (/tmp copy).
  outputFileTracingIncludes: { "/**": ["./prisma/preview-seed.db"] },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
};
export default nextConfig;

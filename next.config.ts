import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Ship seeded template DB with server bundle for preview (/tmp copy).
  // The repository/Vercel slug remains "agentluice"; product name is Louis Agent.
  outputFileTracingIncludes: { "/**": ["./prisma/preview-seed.db"] },
  async redirects() {
    return [
      // Retired idea-workspace route (docs/51): old bookmarks and any
      // stale server-action redirects land on the dashboard, not a 404.
      // 307 (not cached forever) in case the path is ever reused.
      { source: "/dashboard/w/:path*", destination: "/dashboard", permanent: false },
      { source: "/dashboard/w", destination: "/dashboard", permanent: false },
    ];
  },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self' 'unsafe-inline' https://checkout.razorpay.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://lumberjack.razorpay.com; frame-src https://api.razorpay.com https://checkout.razorpay.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'" },
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
      ],
    }];
  },
};
export default nextConfig;

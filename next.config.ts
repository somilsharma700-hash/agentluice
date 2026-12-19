import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Perf: AVIF first, cap generated widths (source photos are 1200px,
  // so 3840w variants were pure waste), cache optimized images a day.
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400,
    deviceSizes: [360, 480, 640, 768, 1024, 1280, 1600, 1920],
  },
  experimental: { optimizePackageImports: ["lucide-react"] },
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
    return [
    // Static photos/brand art: 1-day cache + stale-while-revalidate
    // (was max-age=0 must-revalidate on every view).
    {
      source: "/(samples|brand)/:path*",
      headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
    },
    {
      source: "/(.*)",
      headers: [
        { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self' 'unsafe-inline' https://checkout.razorpay.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://lumberjack.razorpay.com; frame-src https://api.razorpay.com https://checkout.razorpay.com https://www.google.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'" },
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

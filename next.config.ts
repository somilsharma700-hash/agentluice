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
  // The repository/Vercel slug remains "agentluice"; product name is AgentLuice.
  outputFileTracingIncludes: { "/**": ["./prisma/preview-seed.db"] },
  async redirects() {
    return [
      // Retired idea-workspace route (docs/51): old bookmarks and any
      // stale server-action redirects land on the dashboard, not a 404.
      // 307 (not cached forever) in case the path is ever reused.
      { source: "/dashboard/w/:path*", destination: "/dashboard", permanent: false },
      { source: "/dashboard/w", destination: "/dashboard", permanent: false },
      // Natural URLs a visitor types/guesses must not 404 (persona hunt).
      { source: "/website", destination: "/plans#plan-website", permanent: false },
      { source: "/social", destination: "/social-media", permanent: false },
      { source: "/services", destination: "/plans", permanent: false },
      { source: "/samples", destination: "/templates", permanent: false },
      { source: "/favicon.ico", destination: "/brand/favicon.svg", permanent: false },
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
      // CSP is set per-request in src/middleware.ts (nonce-based).
      headers: [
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

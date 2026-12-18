import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://agentluice.vercel.app";
  return ["", "/plans", "/templates", "/builder", "/whatsapp", "/social-media", "/ads", "/geo", "/how-it-works", "/faq", "/contact", "/trust", "/privacy", "/terms"]
    .map((p) => ({ url: base + p }));
}

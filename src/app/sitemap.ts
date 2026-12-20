import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages = ["", "/plans", "/templates", "/builder", "/whatsapp", "/social-media", "/ads", "/geo", "/how-it-works", "/about", "/faq", "/contact", "/trust", "/privacy", "/terms", "/refund"];
  let templatePages: string[] = [];
  try {
    const templates = await db.template.findMany({
      where: { active: true },
      select: { slug: true },
      orderBy: { sortOrder: "asc" },
    });
    templatePages = templates.map((t) => `/templates/${t.slug}`);
  } catch {
    // Sitemap must never take the site down if the DB is unreachable.
    templatePages = [];
  }
  return [...pages, ...templatePages].map((p) => ({ url: base + p }));
}

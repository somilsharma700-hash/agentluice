import type { Metadata } from "next";

/** Canonical site origin. `agentluice` is only the repository/Vercel
 * slug fallback; the product brand is Agent Louis. Set APP_URL when a
 * real Agent Louis domain starts serving. */
export function siteUrl(): string {
  return (process.env.APP_URL ?? "https://agentluice.vercel.app").replace(/\/$/, "");
}

const OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "Agent Louis — Website, WhatsApp, Social Media and Ads for local businesses",
};

/**
 * Metadata for an indexable public page. Every such page gets its own
 * title/description, a canonical, and explicit Open Graph + Twitter
 * cards WITH the image — a page that overrides `openGraph` without
 * `images` drops the file-convention og:image (docs/63 §5).
 */
export function pageMetadata({
  title,
  description,
  path,
  ogTitle,
  ogDescription,
}: {
  title: string;
  description: string;
  path: string;
  ogTitle?: string;
  ogDescription?: string;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: ogTitle ?? title,
      description: ogDescription ?? description,
      type: "website",
      url: path,
      siteName: "Agent Louis",
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle ?? title,
      description: ogDescription ?? description,
      images: [OG_IMAGE.url],
    },
  };
}

/** Organization + WebSite schema for the homepage. Only facts that are
 * true today: the brand name and the serving URL. No contact details,
 * ratings, reviews or social profiles — none are verified/configured,
 * so none are claimed. */
export function organizationJsonLd() {
  const base = siteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${base}/#organization`,
        name: "Agent Louis",
        url: `${base}/`,
        logo: `${base}/icon`,
        description:
          "Website, WhatsApp, Social Media, Ads and GEO / AI plans for local businesses, managed from one dashboard.",
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        name: "Agent Louis",
        url: `${base}/`,
        publisher: { "@id": `${base}/#organization` },
      },
    ],
  };
}

/** FAQPage schema built from the exact questions/answers rendered on
 * the FAQ page — schema must never say more than the page does. */
export function faqJsonLd(faqs: [string, string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

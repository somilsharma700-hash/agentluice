import { redirect } from "next/navigation";

// Legacy route kept as a redirect to the current service pages.
const TARGETS: Record<string, string> = {
  whatsapp: "/whatsapp",
  social: "/social-media",
  "social-media": "/social-media",
  ads: "/ads",
  geo: "/geo",
};

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect(TARGETS[slug] ?? "/plans");
}

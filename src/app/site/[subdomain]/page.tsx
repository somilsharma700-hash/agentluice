import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { parseJson, subscriptionState } from "@/lib/core";
import { SiteRender } from "@/app/dashboard/builder/[id]/page";
import type { SiteContent } from "@/lib/generator";

export const dynamic = "force-dynamic";

export default async function PublicSite({
  params,
}: { params: Promise<{ subdomain: string }> }) {
  const { subdomain } = await params;
  const project = await db.builderProject.findFirst({
    where: { subdomain, status: "PUBLISHED" },
  });
  if (!project) notFound();
  const sub = await db.subscription.findUnique({
    where: { userId_service: { userId: project!.userId, service: "website" } },
  });
  const state = subscriptionState(sub);
  if (state !== "active" && state !== "grace") {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <h1 className="font-display text-3xl font-black">{project!.name}</h1>
        <p className="mt-3 text-ink-soft">
          Ye website abhi band hai. Dukaan-daar plan renew kare to wapas chalu
          ho jayegi.
        </p>
      </div>
    );
  }
  const content = parseJson<SiteContent>(project!.content, null as never);
  return (
    <div className="py-8">
      <SiteRender content={content} />
    </div>
  );
}

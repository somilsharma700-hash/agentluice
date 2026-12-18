import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { subscriptionState, inr } from "@/lib/core";
import { TemplatePreview, Notice } from "@/components/ui";
import { startBuilderAction } from "@/lib/actions";
export const dynamic = "force-dynamic";
export default async function Builder() {
  const user = await requireUser();
  const [sub, templates, projects, purchases] = await Promise.all([
    db.subscription.findUnique({ where: { userId_service: { userId: user.id, service: "website" } } }),
    db.template.findMany({ where: { active: true }, orderBy: { pricePaise: "asc" } }),
    db.builderProject.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } }),
    db.templatePurchase.findMany({ where: { userId: user.id } }),
  ]);
  const state = subscriptionState(sub);
  const owned = new Set(purchases.map((p) => p.templateId));
  return (
    <div className="mt-6">
      <h1 className="font-display text-3xl font-black">Website Builder</h1>
      {state !== "active" && state !== "grace" && (
        <div className="mt-4"><Notice tone="err">Builder ke liye Website plan ya Bundle chalu karo. <Link href="/pricing" className="underline">Keemat dekho</Link></Notice></div>
      )}
      {projects.length > 0 && (
        <section className="mt-6">
          <h2 className="font-display text-2xl font-black">Meri websites</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {projects.map((p) => (
              <Link key={p.id} href={`/dashboard/builder/${p.id}`} className="receipt rounded-xl p-4">
                <b>{p.name}</b><br />
                <span className="text-sm text-ink-soft">{p.status === "PUBLISHED" ? `Live hai: /site/${p.subdomain}` : "Draft — aage badhao"}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <h2 className="mt-8 font-display text-2xl font-black">Nayi website — design chuno</h2>
      <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((t) => (
          <article key={t.id} className="receipt rounded-xl p-4">
            <TemplatePreview palette={t.palette} layout={t.layout} name={t.name} headline={t.headline} />
            <div className="mt-3 flex items-center justify-between">
              <b>{t.name}</b>
              {t.isPaid
                ? owned.has(t.id)
                  ? <span className="stamp text-teal-deep">Tumhara hai</span>
                  : <span className="stamp text-marigold">{inr(t.pricePaise)}</span>
                : <span className="stamp text-teal-deep">Free</span>}
            </div>
            {!t.isPaid || owned.has(t.id) ? (
              <form action={startBuilderAction} className="mt-3">
                <input type="hidden" name="template" value={t.slug} />
                <button className="w-full rounded-full bg-brick px-5 py-2.5 font-bold text-white">Is design se banao</button>
              </form>
            ) : (
              <Link href={`/templates/${t.slug}`} className="mt-3 block rounded-full bg-ink px-5 py-2.5 text-center font-bold text-paper">Design khareedo</Link>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

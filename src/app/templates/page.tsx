import Link from "next/link";
import { db } from "@/lib/db";
import { TemplatePreview } from "@/components/ui";
import { inr } from "@/lib/core";
export const dynamic = "force-dynamic";
export default async function Templates() {
  const templates = await db.template.findMany({ where: { active: true }, orderBy: { pricePaise: "asc" } });
  return (
    <div className="py-10">
      <h1 className="font-display text-4xl font-black">Design ki dukaan</h1>
      <p className="mt-2 text-ink-soft">Design chuno, taiyaar jawab do, website taiyaar. Free design plan ke saath, paid design ek baar khareedo — hamesha tumhara.</p>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((t) => (
          <article key={t.id} className="receipt rounded-xl p-4">
            <TemplatePreview palette={t.palette} layout={t.layout} name={t.name} headline={t.headline} />
            <div className="mt-3 flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-black">{t.name}</h2>
                <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{t.businessType}</p>
              </div>
              {t.isPaid
                ? <span className="stamp text-marigold">{inr(t.pricePaise)}</span>
                : <span className="stamp text-teal-deep">Free</span>}
            </div>
            <p className="mt-2 text-sm text-ink-soft">{t.description}</p>
            <Link href={`/templates/${t.slug}`} className="mt-4 block rounded-full bg-ink px-5 py-2.5 text-center font-bold text-paper">Design dekho</Link>
          </article>
        ))}
      </div>
    </div>
  );
}

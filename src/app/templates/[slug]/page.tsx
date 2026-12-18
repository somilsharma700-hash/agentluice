import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { TemplatePreview, Notice } from "@/components/ui";
import { inr, parseJson } from "@/lib/core";
import { currentUser } from "@/lib/auth";
import { startBuilderAction, createOrderAction } from "@/lib/actions";
export const dynamic = "force-dynamic";
export default async function TemplateDetail({ params, searchParams }: {
  params: Promise<{ slug: string }>; searchParams: Promise<{ locked?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const t = await db.template.findUnique({ where: { slug } });
  if (!t) notFound();
  const user = await currentUser();
  const owned = user && t!.isPaid
    ? await db.templatePurchase.findUnique({ where: { userId_templateId: { userId: user.id, templateId: t!.id } } })
    : null;
  const chips = parseJson<string[]>(t!.chips, []);
  return (
    <div className="grid gap-8 py-10 md:grid-cols-2">
      <TemplatePreview palette={t!.palette} layout={t!.layout} name={t!.name} headline={t!.headline} />
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">{t!.businessType} ke liye design</p>
        <h1 className="mt-1 font-display text-4xl font-black">{t!.name}</h1>
        <p className="mt-3 text-ink-soft">{t!.description}</p>
        <p className="mt-4 font-display text-3xl font-black">
          {t!.isPaid ? inr(t!.pricePaise) : "Free"}
          {t!.isPaid && <span className="text-sm font-normal text-ink-soft"> ek baar, ek website ke liye, hamesha tumhara</span>}
        </p>
        {sp.locked && <div className="mt-4"><Notice tone="err">Ye paid design hai — pehle khareedo, phir builder me khulega.</Notice></div>}
        <h2 className="mt-6 font-bold">Taiyaar jawab jo milenge</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {chips.map((c) => <span key={c} className="rounded-full border border-line bg-white px-3 py-1 text-sm">{c}</span>)}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          {!t!.isPaid || owned ? (
            <form action={startBuilderAction}>
              <input type="hidden" name="template" value={t!.slug} />
              <button className="rounded-full bg-brick px-6 py-3 font-bold text-white">Is design se website banao</button>
            </form>
          ) : (
            <form action={createOrderAction}>
              <input type="hidden" name="template" value={t!.slug} />
              <button className="rounded-full bg-brick px-6 py-3 font-bold text-white">Design khareedo — {inr(t!.pricePaise)}</button>
            </form>
          )}
          <Link href="/pricing" className="rounded-full border border-ink px-6 py-3 font-bold">Plan dekho</Link>
        </div>
        <p className="mt-3 text-sm text-ink-soft">Builder ke liye Website plan ya Bundle chalu hona chahiye.</p>
      </div>
    </div>
  );
}

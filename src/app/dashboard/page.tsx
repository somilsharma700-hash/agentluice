import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { SERVICES, fmtDate, inr, subscriptionState } from "@/lib/core";
import { Notice } from "@/components/ui";
import { cancelSubscriptionAction, geoInterestAction } from "@/lib/actions";
export const dynamic = "force-dynamic";
export default async function Dashboard({ searchParams }: { searchParams: Promise<{ cancelled?: string; geo?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const [subs, plans, projects, tasks] = await Promise.all([
    db.subscription.findMany({ where: { userId: user.id } }),
    db.plan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.builderProject.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } }),
    db.deliveryTask.findMany({ where: { userId: user.id, status: { not: "DONE" } }, take: 5 }),
  ]);
  const byService = new Map(subs.map((s) => [s.service, s]));
  const singlePlan = (key: string) => plans.find((p) => p.kind === "SINGLE" && p.service === key);
  const bundleLabels = [...new Set(subs.map((s) => s.sourceLabel).filter((l) => l.includes("Bundle")))];
  return (
    <div className="mt-6">
      <h1 className="font-display text-3xl font-black">Mera Khata</h1>
      {sp.cancelled && <div className="mt-4"><Notice>Band karne ki request mil gayi — service period ke aakhir tak chalegi.</Notice></div>}
      {sp.geo && <div className="mt-4"><Notice>GEO/AI me interest note kar liya, chalu hote hi batayenge.</Notice></div>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {SERVICES.map((svc) => {
          const sub = byService.get(svc.key);
          const state = subscriptionState(sub ?? null);
          const plan = singlePlan(svc.key);
          return (
            <article key={svc.key} className="receipt rounded-xl p-5">
              <div className="flex items-start justify-between">
                <h2 className="font-display text-xl font-black">{svc.name}</h2>
                {state === "active" && <span className="stamp text-teal-deep">Chalu hai</span>}
                {state === "grace" && <span className="stamp text-marigold">Grace me hai</span>}
                {(state === "none" || state === "expired") && <span className="stamp text-ink-soft">Band hai</span>}
              </div>
              {sub && state !== "expired" ? (
                <div className="mt-2 text-sm text-ink-soft">
                  <p>{sub.sourceLabel} se chalu · {fmtDate(sub.currentPeriodEnd)} tak</p>
                  {state === "grace" && <p className="font-bold text-marigold">Plan khatm ho gaya hai, website 15 din grace me hai — renew karo.</p>}
                  {sub.cancelAtPeriodEnd
                    ? <p className="font-bold">Period ke aakhir me band ho jayega.</p>
                    : (
                      <form action={cancelSubscriptionAction} className="mt-3">
                        <input type="hidden" name="service" value={svc.key} />
                        <button className="text-sm font-bold text-brick underline">Band karo (period ke aakhir se)</button>
                      </form>
                    )}
                  <Link href={`/checkout?plan=${plan?.slug}&period=monthly`} className="mt-2 inline-block font-bold text-teal-deep underline">Renew karo</Link>
                </div>
              ) : (
                <div className="mt-2">
                  <p className="text-sm text-ink-soft">{plan ? `${inr(plan.monthlyPaise)}/mahina se` : ""}</p>
                  <Link href={`/checkout?plan=${plan?.slug}&period=monthly`} className="mt-3 inline-block rounded-full bg-ink px-5 py-2.5 font-bold text-paper">
                    Chalu karo{plan ? ` — ${inr(plan.monthlyPaise)}/mahina` : ""}
                  </Link>
                </div>
              )}
            </article>
          );
        })}
        <article className="receipt rounded-xl p-5">
          <div className="flex items-start justify-between">
            <h2 className="font-display text-xl font-black">GEO / AI</h2>
            <span className="stamp text-marigold">Jald aa raha hai</span>
          </div>
          <p className="mt-2 text-sm text-ink-soft">AI search me dukaan dikhane wali service taiyaar ho rahi hai.</p>
          <form action={geoInterestAction} className="mt-3">
            <button className="rounded-full border border-ink px-5 py-2.5 font-bold">Interest batao</button>
          </form>
        </article>
        <article className="receipt rounded-xl p-5">
          <h2 className="font-display text-xl font-black">WhatsApp wallet</h2>
          <p className="mt-2 text-sm text-ink-soft">Balance: <b>{inr(user.walletPaise)}</b></p>
          <p className="mt-1 text-xs text-ink-soft">Message kharcha yahin se katega — marketing ~₹1.10, utility ~₹0.20 per message. Wallet recharge live payment judne par chalu hoga.</p>
        </article>
      </div>

      {bundleLabels.length > 0 && (
        <div className="receipt mt-6 rounded-xl p-5">
          <h2 className="font-display text-xl font-black">Bundle sambhalo</h2>
          {bundleLabels.map((label) => (
            <div key={label} className="mt-3 flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-line pb-3">
              <p className="font-semibold">{label}</p>
              <form action={cancelSubscriptionAction}>
                <input type="hidden" name="bundle" value={label} />
                <button className="text-sm font-bold text-brick underline">Poora bundle band karo (period ke aakhir se)</button>
              </form>
            </div>
          ))}
          <Link href="/pricing" className="mt-3 inline-block font-bold text-teal-deep underline">Bundle renew / upgrade karo</Link>
        </div>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section>
          <h2 className="font-display text-2xl font-black">Meri websites</h2>
          {projects.length === 0
            ? <p className="mt-2 text-ink-soft">Abhi koi website nahi bani. <Link href="/dashboard/builder" className="font-bold text-teal-deep underline">Builder kholo</Link></p>
            : projects.map((p) => (
              <Link key={p.id} href={`/dashboard/builder/${p.id}`} className="receipt mt-3 block rounded-xl p-4">
                <b>{p.name}</b> · {p.status === "PUBLISHED" ? `Live: /site/${p.subdomain}` : "Draft"}
              </Link>
            ))}
        </section>
        <section>
          <h2 className="font-display text-2xl font-black">Chalta kaam</h2>
          {tasks.length === 0
            ? <p className="mt-2 text-ink-soft">Abhi koi kaam pending nahi.</p>
            : tasks.map((t) => (
              <div key={t.id} className="receipt mt-3 rounded-xl p-4 text-sm">
                <b>{t.title}</b> · {t.status.replaceAll("_", " ")}
              </div>
            ))}
          <Link href="/dashboard/progress" className="mt-3 inline-block font-bold text-teal-deep underline">Poori progress dekho</Link>
        </section>
      </div>
    </div>
  );
}

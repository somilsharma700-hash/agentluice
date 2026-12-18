
import Link from "next/link";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { Card, buttonVariants } from "@/components/ui";
import { Check } from "lucide-react";
export const dynamic = "force-dynamic";
export default async function Plans({ searchParams }: { searchParams: Promise<Record<string,string>> }) {
  const sp = await searchParams;
  const yearly = sp.billing === "YEARLY";
  const plans = await db.plan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
  return (
    <div className="py-12">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Plans and pricing</p>
      <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">Monthly or yearly. You choose.</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">Every plan is offered with monthly and yearly billing. Starting prices are shown below; anything extra is confirmed with you before payment.</p>
      <div className="mt-6 inline-flex rounded-md border border-line-strong bg-surface p-1" role="group" aria-label="Billing period">
        <Link href="/plans?billing=MONTHLY" className={`rounded px-4 py-2 text-sm font-semibold ${!yearly ? "bg-accent text-white" : "text-ink-soft"}`}>Monthly</Link>
        <Link href="/plans?billing=YEARLY" className={`rounded px-4 py-2 text-sm font-semibold ${yearly ? "bg-accent text-white" : "text-ink-soft"}`}>Yearly</Link>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {plans.map(p=>(
          <Card key={p.id} className="flex flex-col p-6">
            <h2 className="font-display text-2xl font-semibold">{p.name}</h2>
            <p className="mt-1 text-sm font-medium text-accent-deep">{p.tagline}</p>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">{p.description}</p>
            <ul className="mt-3 flex-1 space-y-1.5 text-sm leading-relaxed text-ink-soft">
              {p.deliverables.split("\n").filter(Boolean).slice(0,4).map(x=>(<li key={x} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-accent" aria-hidden />{x}</li>))}
            </ul>
            <p className="mt-5"><span className="font-display text-3xl font-semibold">{rupees(yearly?p.yearlyPaise:p.monthlyPaise)}</span> <span className="text-sm text-ink-soft">/ {yearly?"year":"month"}</span></p>
            <p className="mt-1 text-xs text-ink-soft">{yearly ? `${rupees(Math.round(p.yearlyPaise/12))} / month, billed yearly${p.yearlyPaise < p.monthlyPaise*12 ? ` · you save ${rupees(p.monthlyPaise*12-p.yearlyPaise)} a year` : ""}` : `${rupees(p.yearlyPaise)} / year if you switch`}</p>
            <Link href={`/checkout?plan=${p.slug}&billing=${yearly?"YEARLY":"MONTHLY"}`} className={`${buttonVariants({size:"md"})} mt-4`}>Choose {p.name}</Link>
          </Card>
        ))}
      </div>
      <div className="mt-6 max-w-3xl space-y-2 text-sm leading-relaxed text-ink-soft">
        <p>Taxes, ad spend and message charges, where they apply, are shown separately before payment.</p>
        <p>Renewal: your plan stays active until the end of the paid period. Renew from your dashboard at the price shown there — nothing is charged automatically. Cancel any time from your dashboard; cancellation takes effect at the end of the paid period.</p>
        <p>If we cannot deliver a service you paid for, we refund it in full. Contact support to ask.</p>
      </div>
    </div>
  );
}


import Link from "next/link";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { Badge, Card, buttonVariants } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Plans({ searchParams }: { searchParams: Promise<Record<string,string>> }) {
  const sp = await searchParams;
  const yearly = sp.billing === "YEARLY";
  const plans = await db.plan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
  return (
    <div className="py-12">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Plans and pricing</p>
      <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">Monthly or yearly. You choose.</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">Every plan is offered with monthly and yearly billing. Yearly is ten times the monthly price. Checkout is in test mode in this Phase 1 preview — no real payment is taken.</p>
      <div className="mt-6 inline-flex rounded-md border border-line-strong bg-surface p-1" role="group" aria-label="Billing period">
        <Link href="/plans?billing=MONTHLY" className={`rounded px-4 py-2 text-sm font-semibold ${!yearly ? "bg-accent text-white" : "text-ink-soft"}`}>Monthly</Link>
        <Link href="/plans?billing=YEARLY" className={`rounded px-4 py-2 text-sm font-semibold ${yearly ? "bg-accent text-white" : "text-ink-soft"}`}>Yearly</Link>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {plans.map(p=>(
          <Card key={p.id} className="flex flex-col p-6">
            <h2 className="font-display text-2xl font-semibold">{p.name}</h2>
            <p className="mt-1 text-sm font-medium text-accent-deep">{p.tagline}</p>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-soft">{p.description}</p>
            <p className="mt-5"><span className="font-display text-3xl font-semibold">{rupees(yearly?p.yearlyPaise:p.monthlyPaise)}</span> <span className="text-sm text-ink-soft">/ {yearly?"year":"month"}</span></p>
            <p className="mt-1 text-xs text-ink-soft">{yearly ? `${rupees(p.monthlyPaise)} / month, billed yearly` : `${rupees(p.yearlyPaise)} / year if you switch`}</p>
            <Link href={`/checkout?plan=${p.slug}&billing=${yearly?"YEARLY":"MONTHLY"}`} className={`${buttonVariants({size:"md"})} mt-4`}>Choose {p.name}</Link>
          </Card>
        ))}
      </div>
      <p className="mt-6 flex flex-wrap items-center gap-2 text-sm text-ink-soft"><Badge tone="inferred">Test mode</Badge> Prices are starting prices for this preview and can be changed by our team. Taxes, ad spend and message charges, where they apply, are shown separately before any real payment.</p>
    </div>
  );
}

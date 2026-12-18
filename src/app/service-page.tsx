
import Link from "next/link";
import { Check } from "lucide-react";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { Card, buttonVariants } from "@/components/ui";
export const dynamic = "force-dynamic";
export async function ServicePage({ slug, points }: { slug: string; points: string[] }) {
  const plan = await db.plan.findUnique({ where: { slug } });
  if (!plan) return <div className="py-12"><h1 className="font-display text-3xl font-semibold">Service not found</h1></div>;
  return (
    <div className="py-12">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">{plan.name} plan</p>
      <h1 className="mt-3 max-w-2xl font-display text-4xl leading-tight font-medium tracking-tight">{plan.tagline}</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">{plan.description}</p>
      <div className="mt-8 grid gap-4 md:grid-cols-[2fr_1fr]">
        <Card className="p-6"><h2 className="font-display text-xl font-semibold">What happens after you choose it</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-soft">
            {points.map(x=>(<li key={x} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />{x}</li>))}
          </ul>
        </Card>
        <Card className="p-6"><p className="text-sm text-ink-soft">Starting price</p>
          <p className="mt-1"><span className="font-display text-3xl font-semibold">{rupees(plan.monthlyPaise)}</span> <span className="text-sm text-ink-soft">/ month</span></p>
          <p className="mt-1 text-sm text-ink-soft">or {rupees(plan.yearlyPaise)} / year</p>
          <Link href={`/checkout?plan=${plan.slug}&billing=MONTHLY`} className={`${buttonVariants({size:"md"})} mt-4 w-full`}>Choose {plan.name}</Link>
          <Link href="/contact" className="mt-3 block text-center text-sm font-semibold text-accent-deep underline">Ask us first</Link>
          <p className="mt-3 text-xs leading-relaxed text-ink-soft">Test-mode checkout in this preview. No real payment is taken.</p>
        </Card>
      </div>
    </div>
  );
}

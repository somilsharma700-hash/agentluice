
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { rupees } from "@/lib/catalog";
import { checkoutPlanAction } from "@/lib/pdf-actions";
import { Badge, Card, Notice, buttonVariants } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string,string>> }) {
  const sp = await searchParams;
  const plan = await db.plan.findUnique({ where: { slug: sp.plan || "website" } });
  if (!plan) redirect("/plans");
  const billing = sp.billing === "YEARLY" ? "YEARLY" : "MONTHLY";
  const user = await currentUser();
  const amount = billing === "YEARLY" ? plan!.yearlyPaise : plan!.monthlyPaise;
  return (<div className="mx-auto max-w-2xl py-12">
    <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Checkout</p>
    <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">{plan!.name} plan</h1>
    <div className="mt-5"><Notice tone="warn">Test mode: this checkout is simulated. No real payment will be taken and no card is asked for.</Notice></div>
    <Card className="mt-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-display text-xl font-semibold">{plan!.name} · {billing === "YEARLY" ? "Yearly" : "Monthly"}</h2><p className="mt-1 text-sm text-ink-soft">{plan!.tagline}</p></div>
        <p className="font-display text-3xl font-semibold">{rupees(amount)}</p>
      </div>
      <div className="mt-4 flex gap-2">
        <Link href={`/checkout?plan=${plan!.slug}&billing=MONTHLY`} className={buttonVariants({variant:billing==="MONTHLY"?"primary":"outline",size:"sm"})}>Monthly · {rupees(plan!.monthlyPaise)}</Link>
        <Link href={`/checkout?plan=${plan!.slug}&billing=YEARLY`} className={buttonVariants({variant:billing==="YEARLY"?"primary":"outline",size:"sm"})}>Yearly · {rupees(plan!.yearlyPaise)}</Link>
      </div>
      {user ? (
        <form action={checkoutPlanAction} className="mt-6">
          <input type="hidden" name="plan" value={plan!.slug} /><input type="hidden" name="billing" value={billing} />
          <button className={`${buttonVariants({size:"lg"})} w-full`}>Confirm order (test mode)</button>
          <p className="mt-3 text-sm text-ink-soft">After confirming, {plan!.name} shows as <strong>Active</strong> in your dashboard and an invoice appears in your orders.</p>
        </form>
      ) : (
        <div className="mt-6 space-y-3">
          <Link href="/signup" className={`${buttonVariants({size:"lg"})} w-full`}>Create account to continue</Link>
          <p className="text-center text-sm text-ink-soft">Already have an account? <Link href="/login" className="font-semibold text-accent-deep underline">Log in</Link>, then choose this plan again.</p>
        </div>
      )}
      <p className="mt-4 flex items-center gap-2 text-xs text-ink-soft"><Badge tone="inferred">Test mode</Badge> Real payments start after payment-provider verification. Taxes and pass-through charges will be shown before any real charge.</p>
    </Card></div>);
}

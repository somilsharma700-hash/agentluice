import Link from "next/link";
import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { rupees } from "@/lib/catalog";
import { checkoutPlanAction } from "@/lib/pdf-actions";
import { isActive, HONEST, fmtDate } from "@/lib/status";
import { razorpayConfigured } from "@/lib/integrations";
import { Card, Notice, buttonVariants } from "@/components/ui";
import { IdemField, SubmitButton } from "@/components/client-bits";
export const dynamic = "force-dynamic";
export const metadata = { title: "Checkout — Louis Agent" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const plan = await db.plan.findUnique({ where: { slug: sp.plan || "website" } });
  if (!plan || !plan.active) redirect("/plans?error=" + encodeURIComponent("That plan is not available."));
  const billing = sp.billing === "YEARLY" ? "YEARLY" : "MONTHLY";
  const user = await currentUser();
  const amount = billing === "YEARLY" ? plan!.yearlyPaise : plan!.monthlyPaise;
  const sub = user
    ? await db.subscription.findUnique({ where: { userId_planId: { userId: user.id, planId: plan!.id } } })
    : null;
  const active = isActive(sub);
  const next = `/checkout?plan=${plan!.slug}&billing=${billing}`;
  const periodEnd = new Date(active ? sub!.currentPeriodEnd : Date.now());
  periodEnd.setMonth(periodEnd.getMonth() + (billing === "YEARLY" ? 12 : 1));
  return (
    <div className="mx-auto max-w-2xl py-12">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Checkout</p>
      <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">{plan!.name} plan</h1>
      <div className="mt-5 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {!razorpayConfigured() && <Notice tone="warn">{HONEST.checkout}</Notice>}
      </div>
      <Card className="mt-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold">{plan!.name} · {billing === "YEARLY" ? "Yearly" : "Monthly"}</h2>
            <p className="mt-1 text-sm text-ink-soft">{plan!.tagline}</p>
          </div>
          <p className="font-display text-3xl font-semibold">{rupees(amount)}</p>
        </div>
        <div className="mt-4 flex gap-2" role="group" aria-label="Billing period">
          <Link href={`/checkout?plan=${plan!.slug}&billing=MONTHLY`} aria-current={billing === "MONTHLY" ? "page" : undefined} className={buttonVariants({ variant: billing === "MONTHLY" ? "primary" : "outline", size: "sm" })}>Monthly · {rupees(plan!.monthlyPaise)}</Link>
          <Link href={`/checkout?plan=${plan!.slug}&billing=YEARLY`} aria-current={billing === "YEARLY" ? "page" : undefined} className={buttonVariants({ variant: billing === "YEARLY" ? "primary" : "outline", size: "sm" })}>Yearly · {rupees(plan!.yearlyPaise)}</Link>
        </div>
        <ul className="mt-5 space-y-1.5 border-t border-line pt-4 text-sm leading-relaxed text-ink-soft">
          {plan!.deliverables.split("\n").filter(Boolean).slice(0, 4).map((x) => (
            <li key={x} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-accent" aria-hidden />{x}</li>
          ))}
        </ul>
        <dl className="mt-5 space-y-1.5 border-t border-line pt-4 text-sm text-ink-soft">
          <div className="flex justify-between"><dt>{plan!.name} ({billing === "YEARLY" ? "1 year" : "1 month"})</dt><dd className="font-semibold text-ink">{rupees(amount)}</dd></div>
          <div className="flex justify-between"><dt>Taxes, ad spend, message charges</dt><dd>Shown separately where they apply</dd></div>
          <div className="flex justify-between"><dt>Active until</dt><dd className="font-semibold text-ink">{fmtDate(periodEnd)}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 text-base"><dt className="font-semibold text-ink">Total today</dt><dd className="font-display font-semibold text-ink">{rupees(amount)}</dd></div>
        </dl>
        {active && (
          <p className="mt-4 rounded-md bg-accent-soft px-4 py-3 text-sm text-accent-deep">
            {plan!.name} is already active until {fmtDate(sub!.currentPeriodEnd)}. Paying now extends it to {fmtDate(periodEnd)}.
          </p>
        )}
        {user ? (
          <form action={checkoutPlanAction} className="mt-6">
            <IdemField />
            <input type="hidden" name="plan" value={plan!.slug} />
            <input type="hidden" name="billing" value={billing} />
            <SubmitButton className="w-full py-3 text-base" pendingLabel="Processing payment…">
              {`Pay ${rupees(amount)}`}
            </SubmitButton>
            <p className="mt-3 text-center text-sm text-ink-soft">
              {active ? "Your service extends immediately and a new invoice appears in your dashboard."
                : `${plan!.name} becomes Active in your dashboard immediately, with an invoice in Orders & invoices.`}
            </p>
          </form>
        ) : (
          <div className="mt-6 space-y-3">
            <Link href={`/signup?next=${encodeURIComponent(next)}`} className={`${buttonVariants({ size: "lg" })} w-full`}>Create account to continue</Link>
            <p className="text-center text-sm text-ink-soft">
              Already have an account?{" "}
              <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-accent-deep underline">Log in</Link>
              {" "}— your chosen plan stays selected.
            </p>
          </div>
        )}
        <p className="mt-4 text-xs leading-relaxed text-ink-soft">
          By paying you agree to our <Link href="/terms" className="underline">terms</Link>. Cancel any time from your dashboard; the plan stays active until the end of the paid period. If we cannot deliver a service you paid for, we refund it in full.
        </p>
      </Card>
    </div>
  );
}

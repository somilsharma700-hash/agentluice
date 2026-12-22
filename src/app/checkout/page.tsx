import Link from "next/link";
import { redirect } from "next/navigation";
import { Check, X, ShieldCheck } from "lucide-react";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { rupees } from "@/lib/catalog";
import { checkoutPlanAction } from "@/lib/pdf-actions";
import { isActive, HONEST, fmtDate } from "@/lib/status";
import { razorpayConfigured, testPaymentsAllowed } from "@/lib/integrations";
import { Notice, buttonVariants } from "@/components/ui";
import { parseQueue, queueParam, checkoutPath } from "@/lib/checkout-queue";
import { addMonthsClamped } from "@/lib/orders";
import { IdemField, SubmitButton } from "@/components/client-bits";
import { PaymentMarks } from "./payment-marks";
import { BuyerTrust, loadPublicSettings, payablePaise } from "@/components/buyer-trust";
import { Suspense } from "react";
import { NoticeToast } from "@/components/library-bits";
export const dynamic = "force-dynamic";
export const metadata = { title: "Checkout — AgentLuice", robots: { index: false, follow: false } };
/** Checkout progress: Plan → Account → Payment. `current` is 1-based. */
function CheckoutSteps({ current }: { current: 1 | 2 | 3 }) {
  const steps = ["Choose plan", "Your account", "Payment"];
  return (
    <ol aria-label="Checkout progress" className="mt-5 flex items-center gap-2">
      {steps.map((stepLabel, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <li key={stepLabel} className="flex items-center gap-2" aria-current={active ? "step" : undefined}>
            <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-micro font-semibold tabular-nums ${done ? "bg-accent text-white" : active ? "bg-ink text-paper" : "border border-line-strong text-ink-faint"}`}>
              {done ? <Check size={12} /> : n}
            </span>
            <span className={`text-note whitespace-nowrap ${active ? "font-semibold text-ink" : done ? "font-medium text-ink-soft" : "text-ink-faint"} ${active ? "" : "max-sm:hidden"}`}>{stepLabel}</span>
            {n < steps.length && <span aria-hidden className={`mx-1 h-px w-6 sm:w-10 ${done ? "bg-accent" : "bg-line-strong"}`} />}
          </li>
        );
      })}
    </ol>
  );
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const plan = await db.plan.findUnique({ where: { slug: sp.plan || "website" } });
  if (!plan || !plan.active) redirect("/plans?error=" + encodeURIComponent("That plan is not available."));
  const billing = sp.billing === "YEARLY" ? "YEARLY" : "MONTHLY";
  // Services picked on the plans counter: plan + queue is ONE cart by
  // default (single confirm/payment/invoice); mode=sequential is the
  // preserved one-at-a-time queue fallback. Re-validated against
  // active plans; unknown slugs drop.
  const queueSlugs = parseQueue(sp.queue, plan!.slug);
  const queuedPlans = queueSlugs.length
    ? await db.plan.findMany({ where: { slug: { in: queueSlugs }, active: true } })
    : [];
  const queued = queueSlugs
    .map((slug) => queuedPlans.find((q) => q.slug === slug))
    .filter((q): q is NonNullable<typeof q> => Boolean(q));
  const queue = queued.map((q) => q.slug);
  const sequential = sp.mode === "sequential" && queue.length > 0;
  const cart = queue.length > 0 && !sequential;
  const cartPlans = [plan!, ...queued];
  const modeParam = sequential ? "&mode=sequential" : "";
  const template = sp.template ? await db.template.findUnique({ where: { slug: sp.template } }) : null;
  const user = await currentUser();
  const amount = billing === "YEARLY" ? plan!.yearlyPaise : plan!.monthlyPaise;
  const sub = user
    ? await db.subscription.findUnique({ where: { userId_planId: { userId: user.id, planId: plan!.id } } })
    : null;
  const active = isActive(sub);
  const next = `/checkout?plan=${plan!.slug}&billing=${billing}${template ? `&template=${template.slug}` : ""}${queueParam(queue)}${modeParam}`;
  const settings = await loadPublicSettings();
  const dueTodayPaise = payablePaise(amount, settings);
  const templateDuePaise = template && template.tier === "PAID" ? template.pricePaise : 0;
  const templatePayablePaise = payablePaise(templateDuePaise, settings);
  const queuedTotalPaise = queued.reduce(
    (sum, q) => sum + payablePaise(billing === "YEARLY" ? q.yearlyPaise : q.monthlyPaise, settings), 0);
  // Cart total is taxed once on the summed price, exactly as the
  // server charges it — the shown total can never differ by rounding.
  const cartDuePaise = payablePaise(
    amount + queued.reduce((sum, q) => sum + (billing === "YEARLY" ? q.yearlyPaise : q.monthlyPaise), 0), settings);
  const totalDuePaise = cart ? cartDuePaise : dueTodayPaise;
  // One truth for payment state: notice, button, summary label and
  // terms line all derive from this, so they can never contradict.
  const payMode = razorpayConfigured() ? "gateway" : testPaymentsAllowed() ? "instant" : "confirm-only";
  const periodEnd = addMonthsClamped(
    new Date(active ? sub!.currentPeriodEnd : Date.now()),
    billing === "YEARLY" ? 12 : 1);
  return (
    <div className="rise mx-auto max-w-4xl py-8 sm:py-12">
      <Suspense fallback={null}><NoticeToast /></Suspense>
      <div className="border-b border-line pb-5">
        <h1 className="display-md">{cart ? cartPlans.map((q) => q.name).join(" + ") : `${plan!.name} plan`}</h1>
        {cart
          ? <p className="mt-1.5 text-body text-ink-soft">{`One checkout for all ${cartPlans.length} services — one payment, one invoice, all start together.`}</p>
          : <p className="mt-1.5 text-body text-ink-soft">{plan!.tagline.replaceAll("a AgentLuice", "an AgentLuice").replaceAll("a AgentLuice", "an AgentLuice").replaceAll("AgentLuice", "AgentLuice")}</p>}
        <CheckoutSteps current={user ? 3 : 2} />
        <p className="mt-2 text-note text-ink-soft">Step 1 choose plan · Step 2 your account · Step 3 payment. {user ? "You are signed in, so only payment is left." : "Create your account next — your plan choice stays selected."}</p>
      </div>
      {(sp.error || !razorpayConfigured()) && (
        <div className="mt-4 space-y-3">
          {sp.error && <Notice tone="err">{sp.error}</Notice>}
          {payMode !== "gateway" && <Notice>{payMode === "instant" ? (cart ? "Confirm your order and all your services start right away. Your invoice appears in Orders & invoices." : "Confirm your order and your service starts right away. Your invoice appears in Orders & invoices.") : HONEST.checkout}</Notice>}
        </div>
      )}
      <div className="mt-6 grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_320px] lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="panel p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-body font-semibold tracking-tight">{plan!.name} · {billing === "YEARLY" ? "Yearly" : "Monthly"}</h2>
              <p className="mt-1 text-sm text-ink-soft">Choose how often you are billed. You can cancel any time.</p>
            </div>
            <div className="text-right">
              <p className="text-3xl leading-none font-semibold tracking-tight tabular-nums">{rupees(totalDuePaise)}</p>
              {cart && <p className="mt-1 text-note text-ink-soft">for all {cartPlans.length} services</p>}
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface-2 p-1" role="group" aria-label="Billing period">
            <Link href={`/checkout?plan=${plan!.slug}&billing=MONTHLY${template ? `&template=${template.slug}` : ""}${queueParam(queue)}${modeParam}`} aria-current={billing === "MONTHLY" ? "page" : undefined}
              className={`flex min-h-11 items-center justify-center gap-1 rounded-lg px-2 py-2.5 text-center text-note whitespace-nowrap transition-colors ${billing === "MONTHLY" ? "bg-surface font-semibold text-ink shadow-card ring-1 ring-line-strong" : "font-medium text-ink-soft hover:text-ink"}`}>
              Monthly · <span className="tabular-nums">{rupees(plan!.monthlyPaise)}/month</span>
            </Link>
            <Link href={`/checkout?plan=${plan!.slug}&billing=YEARLY${template ? `&template=${template.slug}` : ""}${queueParam(queue)}${modeParam}`} aria-current={billing === "YEARLY" ? "page" : undefined}
              className={`flex min-h-11 items-center justify-center gap-1 rounded-lg px-2 py-2.5 text-center text-note whitespace-nowrap transition-colors ${billing === "YEARLY" ? "bg-surface font-semibold text-ink shadow-card ring-1 ring-line-strong" : "font-medium text-ink-soft hover:text-ink"}`}>
              Yearly · <span className="tabular-nums">{rupees(plan!.yearlyPaise)}/year</span>
            </Link>
          </div>
          <h3 className="mt-6 font-mono text-micro font-semibold tracking-[0.14em] text-ink-soft uppercase">What is included</h3>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-ink-soft">
            {plan!.deliverables.replaceAll("a AgentLuice", "an AgentLuice").replaceAll("a AgentLuice", "an AgentLuice").replaceAll("AgentLuice", "AgentLuice").split("\n").filter(Boolean).map((x) => (
              <li key={x} className={`flex gap-2.5 ${x.startsWith("Not included:") ? "text-ink-faint" : ""}`}>
                  {x.startsWith("Not included:")
                    ? <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-danger-soft"><X size={11} className="text-danger" aria-hidden /></span>
                    : <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-accent-soft"><Check size={11} className="text-accent-deep" aria-hidden /></span>}
                  {x}
                </li>
            ))}
          </ul>
          {!active && sub?.status === "PENDING_PAYMENT" && (
            <p role="status" className="mt-5 rounded-xl border border-warn/40 bg-warn-soft px-4 py-3 text-sm leading-relaxed text-warn">
              <strong>Pending payment:</strong> an earlier {plan!.name} order is still awaiting payment — nothing has been charged for it yet.
              Paying here completes that order; you can also resume or cancel it from{" "}
              <Link href="/dashboard/orders" className="font-semibold underline tap-inline underline-offset-2">Orders &amp; invoices</Link>.
            </p>
          )}
          {active && (
            <p className="mt-5 rounded-xl border border-accent/25 bg-accent-soft/60 px-4 py-3 text-sm leading-relaxed text-accent-deep">
              {plan!.name} is already active until {fmtDate(sub!.currentPeriodEnd)}. Paying now extends it to {fmtDate(periodEnd)}.
            </p>
          )}
        </section>

        <section id="order-summary" className="panel scroll-mt-24 overflow-hidden md:sticky md:top-20">
          <h2 className="border-b border-line px-5 py-3.5 text-body font-semibold tracking-tight">Order summary</h2>
          <div className="px-5 py-4">
            <dl className="space-y-2.5 text-sm text-ink-soft">
              <div className="flex items-baseline justify-between gap-3"><dt>{plan!.name} ({billing === "YEARLY" ? "1 year" : "1 month"})</dt><dd className="font-semibold text-ink tabular-nums">{rupees(dueTodayPaise)}</dd></div>
              {cart && queued.map((q) => (
                <div key={q.slug} className="flex items-baseline justify-between gap-3"><dt>{q.name} ({billing === "YEARLY" ? "1 year" : "1 month"})</dt><dd className="font-semibold text-ink tabular-nums">{rupees(payablePaise(billing === "YEARLY" ? q.yearlyPaise : q.monthlyPaise, settings))}</dd></div>
              ))}
              {template && <div className="flex items-baseline justify-between gap-3"><dt>Template: {template.name}</dt><dd className="text-right">{template.tier === "PAID" ? `${rupees(template.pricePaise)} one-time, due at publish — not today` : "Included — ₹0 extra"}</dd></div>}
              {templateDuePaise > 0 && <div className="flex items-baseline justify-between gap-3"><dt>First {billing === "YEARLY" ? "year" : "month"} total if you publish (plan + template)</dt><dd className="font-semibold text-ink tabular-nums">{rupees(totalDuePaise + templatePayablePaise)}</dd></div>}
              <div className="flex items-baseline justify-between gap-3"><dt>GST</dt><dd className="text-right">{settings.taxEnabled ? (settings.taxInclusive ? `Included in the price above (${settings.taxRatePercent}%)` : `Added in the total above (${settings.taxRatePercent}%)`) : "Not charged on this order"}</dd></div>
              {cartPlans.some((q) => q.slug === "ads") && <div className="flex items-baseline justify-between gap-3"><dt>Ad spend</dt><dd className="text-right">Paid to Meta/Google separately — you set the budget; not included above</dd></div>}
              {cartPlans.some((q) => q.slug === "whatsapp") && <div className="flex items-baseline justify-between gap-3"><dt>Message charges</dt><dd className="text-right">Meta conversation charges are separate, shown before you send</dd></div>}
              <div className="flex items-baseline justify-between gap-3"><dt>Active until, after payment</dt><dd className="font-semibold text-ink tabular-nums">{fmtDate(periodEnd)}</dd></div>
              {cart && (
                <div className="border-t border-line pt-3 text-note leading-relaxed">
                  <dt className="font-semibold text-ink">{`All ${cartPlans.length} services in this one checkout`}</dt>
                  <dd className="mt-1">
                    <span className="block text-ink-soft">One confirm starts every service above, with one invoice. Remove any service, or buy them one at a time instead.</span>
                    <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                      {cartPlans.map((q) => (
                        <Link key={q.slug} href={checkoutPath(cartPlans.map((x) => x.slug).filter((x) => x !== q.slug), billing, { template: template?.slug })}
                          className="font-semibold text-accent-deep underline underline-offset-2">Remove {q.name}</Link>
                      ))}
                      <Link href={checkoutPath(cartPlans.map((x) => x.slug), billing, { sequential: true, template: template?.slug })}
                        className="font-semibold text-accent-deep underline underline-offset-2">Buy one at a time instead</Link>
                    </span>
                  </dd>
                </div>
              )}
              {sequential && (
                <div className="border-t border-line pt-3 text-note leading-relaxed">
                  <dt className="font-semibold text-ink">Next in your checkout queue</dt>
                  <dd className="mt-1">{queued.map((q) => `${q.name} · ${rupees(billing === "YEARLY" ? q.yearlyPaise : q.monthlyPaise)}`).join("  →  ")}
                    <span className="block text-ink-soft">After this step you go straight to {queued[0].name} checkout. Each service is invoiced separately; you can stop after any step, or remove a queued service below.</span>
                    <span className="mt-1.5 block font-semibold text-ink tabular-nums">Total for all {queued.length + 1} steps: {rupees(dueTodayPaise + queuedTotalPaise)}{templateDuePaise > 0 ? `, plus ${rupees(templatePayablePaise)} template at publish` : ""}.</span>
                    <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                      {queued.map((q) => (
                        <Link key={q.slug} href={`/checkout?plan=${plan!.slug}&billing=${billing}${template ? `&template=${template.slug}` : ""}${queueParam(queue.filter((x) => x !== q.slug))}${modeParam}`}
                          className="font-semibold text-accent-deep underline underline-offset-2">Remove {q.name}</Link>
                      ))}
                      <Link href={checkoutPath(cartPlans.map((x) => x.slug), billing, { template: template?.slug })}
                        className="font-semibold text-accent-deep underline underline-offset-2">Buy all together instead</Link>
                    </span>
                  </dd>
                </div>
              )}
              <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3"><dt className="font-semibold text-ink">{payMode === "gateway" ? (sequential ? "Due today — this step" : "Due today") : "Order total — no payment taken on this page today"}</dt><dd className="text-2xl leading-none font-semibold tracking-tight text-ink tabular-nums">{rupees(totalDuePaise)}</dd></div>
            </dl>
            {user ? (
              <form action={checkoutPlanAction} className="mt-5">
                {/* key remounts per step: soft navigation to the next queued plan
                    must mint a fresh idempotency key, or step 2 replays step 1. */}
                <IdemField key={`${plan!.slug}-${billing}-${queue.join(",")}-${sequential ? "seq" : "cart"}`} />
                <input type="hidden" name="plan" value={plan!.slug} />
                <input type="hidden" name="billing" value={billing} />
                {queue.length > 0 && <input type="hidden" name="queue" value={queue.join(",")} />}
                {sequential && <input type="hidden" name="mode" value="sequential" />}
                <SubmitButton className="w-full rounded-xl py-3 text-base tabular-nums" pendingLabel={payMode === "gateway" ? "Processing payment…" : payMode === "instant" ? "Starting your service…" : "Saving your order…"}>
                  {payMode === "gateway" ? `Pay ${rupees(totalDuePaise)}` : payMode === "instant" ? (cart ? `Start all ${cartPlans.length} services now` : `Start ${plan!.name} now`) : "Confirm order — no payment yet"}
                </SubmitButton>
                <p className="mt-3 text-center text-note leading-relaxed text-ink-soft">
                  {payMode !== "confirm-only"
                    ? (cart ? `All ${cartPlans.length} services become Active in your dashboard immediately, with one invoice in Orders & invoices.`
                      : active ? "Your service extends immediately and a new invoice appears in your dashboard."
                      : `${plan!.name} becomes Active in your dashboard immediately, with an invoice in Orders & invoices.`)
                    : "Nothing is charged now — see the note above."}
                </p>
              </form>
            ) : (
              <div className="mt-5 space-y-3">
                <Link href={`/signup?next=${encodeURIComponent(next)}`} className={`${buttonVariants({ size: "lg" })} w-full`}>Create account to continue</Link>
                <p className="text-center text-sm text-ink-soft">
                  Already have an account?{" "}
                  <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">Log in</Link>
                  {" "}— your chosen plan stays selected.
                </p>
              </div>
            )}
            <p className="mt-4 flex items-start gap-2 border-t border-line pt-4 text-note leading-relaxed text-ink-soft">
              <ShieldCheck size={16} aria-hidden className="mt-0.5 shrink-0 text-accent" />
              <span>{payMode === "gateway"
                ? "Payment is processed securely by Razorpay — your card details never touch AgentLuice. "
                : ""}
                Cancel any time; your invoice appears in your dashboard.</span>
            </p>
            <p className="mt-3 text-note font-medium text-ink-soft">{payMode === "gateway" ? "Payment method: UPI, cards and netbanking via Razorpay." : payMode === "instant" ? "Payment: no payment is taken on this page today and no card details are asked. Confirm to start; your invoice appears in your dashboard." : "Payment method: nothing is charged on this page; our team shares the payment step next."}</p>
            <PaymentMarks configured={razorpayConfigured()} />
            <p className="mt-3 text-xs leading-relaxed text-ink-soft">
              {payMode === "gateway" ? "By paying you agree to our" : "By confirming you agree to our"} <Link href="/terms" className="underline tap-inline underline-offset-2">terms</Link>. Cancel any time from your dashboard; the plan stays active until the end of the paid period. If we cannot deliver a service you paid for, we refund it in full.
            </p>
          </div>
        </section>
      </div>
      <div className="panel mt-4 px-5 py-4">
        <BuyerTrust variant="compact" />
      </div>
      {/* Phone: total + confirm always one tap away (re-audit P1). */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <p className="min-w-0 flex-1 text-sm">
            <span className="block text-xs text-ink-soft">{cart ? `${cartPlans.length} services` : plan!.name} · {billing === "YEARLY" ? "1 year" : "1 month"}{payMode !== "gateway" ? " · no payment today" : ""}</span>
            <span className="text-lg font-semibold tabular-nums">{rupees(totalDuePaise)}</span>
          </p>
          <a href="#order-summary" className={`${buttonVariants({ size: "lg" })} shrink-0`}>
            {user ? (payMode === "gateway" ? "Review & pay" : "Review & confirm") : "Continue"}
          </a>
        </div>
      </div>
      <div aria-hidden className="h-20 md:hidden" />
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import {
  isActive, subState, label, TASK_LABEL, DELIVERABLE_LABEL, fmtDate,
} from "@/lib/status";
import {
  approveDeliverableAction, cancelSubscriptionAction, resumeSubscriptionAction,
} from "@/lib/pdf-actions";
import { Badge, Card, Notice, buttonVariants, inputCls } from "@/components/ui";
import { SubmitButton } from "@/components/client-bits";
export const dynamic = "force-dynamic";
export default async function Page({
  params, searchParams,
}: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const { slug } = await params;
  const sp = await searchParams;
  const plan = await db.plan.findUnique({ where: { slug } });
  if (!plan) notFound();
  const [sub, task, deliverables] = await Promise.all([
    db.subscription.findUnique({ where: { userId_planId: { userId: user.id, planId: plan!.id } } }),
    db.serviceTask.findFirst({ where: { userId: user.id, service: slug }, orderBy: { updatedAt: "desc" } }),
    db.serviceDeliverable.findMany({ where: { userId: user.id, service: slug }, orderBy: { createdAt: "desc" } }),
  ]);
  const active = isActive(sub);
  const state = subState(sub);
  const waiting = deliverables.filter((d) => d.status === "WAITING_APPROVAL");
  return (
    <div>
      <h1 className="font-display text-3xl font-medium tracking-tight">{plan!.name}</h1>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-ink-soft">
        {active ? <Badge tone="verified">Active</Badge>
          : state === "expired" ? <Badge tone="unknown">Expired</Badge>
          : state === "pending-payment" ? <Badge tone="inferred">Pending payment</Badge>
          : <Badge>Inactive</Badge>}
        <span>{plan!.tagline}</span>
      </p>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.notice && <Notice>{sp.notice}</Notice>}
      </div>

      {active ? (
        <>
          <Card className="mt-6 p-6">
            <h2 className="font-display text-xl font-semibold">Service status</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Queue status: <strong className="text-ink">{label(TASK_LABEL, task?.status || "SETUP")}</strong>
              {task?.assignee ? <> · with {task.assignee}</> : null}. {task?.note || "Our team is setting this up and will update the status here."}
            </p>
            <p className="mt-2 text-sm text-ink-soft">
              {sub!.billing === "YEARLY" ? "Yearly" : "Monthly"} plan · active until {fmtDate(sub!.currentPeriodEnd)}
              {sub!.cancelAtPeriodEnd ? " · cancelled — will not renew" : ""}.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/checkout?plan=${plan!.slug}&billing=${sub!.billing}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                Renew / extend
              </Link>
              {sub!.cancelAtPeriodEnd ? (
                <form action={resumeSubscriptionAction}>
                  <input type="hidden" name="plan" value={plan!.slug} />
                  <SubmitButton className="border border-line-strong bg-surface text-ink hover:border-accent" pendingLabel="Saving…">Keep my plan</SubmitButton>
                </form>
              ) : (
                <form action={cancelSubscriptionAction}>
                  <input type="hidden" name="plan" value={plan!.slug} />
                  <SubmitButton className="border border-line-strong bg-surface text-ink hover:border-brick hover:text-brick" pendingLabel="Cancelling…">Cancel plan</SubmitButton>
                </form>
              )}
              <Link href="/dashboard/support" className={buttonVariants({ variant: "ghost", size: "sm" })}>Message our team</Link>
            </div>
            <p className="mt-3 text-xs text-ink-soft">Cancelling keeps the service active until {fmtDate(sub!.currentPeriodEnd)}. Nothing is charged automatically.</p>
          </Card>

          <Card className="mt-4 p-6">
            <h2 className="font-display text-xl font-semibold">What is included</h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-soft">
              {plan!.deliverables.split("\n").filter(Boolean).map((x) => (
                <li key={x} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />{x}</li>
              ))}
            </ul>
          </Card>

          <Card className="mt-4 p-6">
            <h2 className="font-display text-xl font-semibold">
              Deliverables{waiting.length > 0 ? ` — ${waiting.length} waiting for your approval` : ""}
            </h2>
            {deliverables.length ? (
              <ul className="mt-4 space-y-3">
                {deliverables.map((d) => (
                  <li key={d.id} className="rounded-md border border-line px-4 py-3">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      {d.title}
                      <Badge tone={d.status === "WAITING_APPROVAL" ? "inferred" : d.status === "APPROVED" || d.status === "DELIVERED" ? "verified" : "neutral"}>
                        {label(DELIVERABLE_LABEL, d.status)}
                      </Badge>
                      <span className="font-normal text-ink-soft">{fmtDate(d.createdAt)}</span>
                    </p>
                    {d.note && <p className="mt-1 text-sm leading-relaxed text-ink-soft">{d.note}</p>}
                    {d.status === "WAITING_APPROVAL" && (
                      <form action={approveDeliverableAction} className="mt-3 flex flex-wrap items-end gap-2">
                        <input type="hidden" name="id" value={d.id} />
                        <div className="min-w-52 flex-1">
                          <label htmlFor={`note-${d.id}`} className="block text-xs font-semibold text-ink-soft">Note for our team (optional)</label>
                          <input id={`note-${d.id}`} name="note" className={`${inputCls} mt-1 py-2`} placeholder="Anything to change?" />
                        </div>
                        <SubmitButton name="decision" pendingLabel="Saving…">Approve</SubmitButton>
                        <button name="decision" value="CHANGES" className={buttonVariants({ variant: "outline", size: "md" })}>Request changes</button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Nothing delivered yet. Work our team prepares for you — posts, campaigns, setup steps — appears here for your approval before anything is published.
              </p>
            )}
          </Card>
        </>
      ) : (
        <Card className="mt-6 p-6">
          <h2 className="font-display text-xl font-semibold">
            {state === "expired" ? "Your plan has ended" : state === "pending-payment" ? "Payment pending" : "Not purchased yet"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            {state === "expired" && sub
              ? `It ended on ${fmtDate(sub.currentPeriodEnd)}. Renew to restart ${plan!.name}.`
              : plan!.description}
          </p>
          <ul className="mt-4 space-y-2 text-sm leading-relaxed text-ink-soft">
            {plan!.deliverables.split("\n").filter(Boolean).map((x) => (
              <li key={x} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />{x}</li>
            ))}
          </ul>
          {plan!.active ? (
            <Link href={`/checkout?plan=${plan!.slug}&billing=MONTHLY`} className={`${buttonVariants({ size: "md" })} mt-5`}>
              {state === "expired" || state === "cancelled" ? "Renew" : "Upgrade"} to {plan!.name} · {rupees(plan!.monthlyPaise)}/month
            </Link>
          ) : (
            <p className="mt-5 text-sm text-ink-soft">This plan is not available for new purchase right now. <Link href="/contact" className="font-semibold text-accent-deep underline">Talk to us</Link></p>
          )}
        </Card>
      )}
    </div>
  );
}

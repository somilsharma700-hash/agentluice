import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, ExternalLink, X } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import {
  isActive, inGrace, subState, label, TASK_LABEL, DELIVERABLE_LABEL, fmtDate,
} from "@/lib/status";
import {
  approveDeliverableAction, cancelSubscriptionAction, resumeSubscriptionAction,
} from "@/lib/pdf-actions";
import { Badge, Notice, buttonVariants, inputCls, MetaLabel } from "@/components/ui";
import { IdemField, SubmitButton } from "@/components/client-bits";
import { SERVICE_INPUT, serviceInputSubject } from "@/lib/service-input-config";
import { submitServiceDetailsAction } from "@/lib/client-dashboard-actions";
import { IntegrationStatus } from "@/components/integration-status";
import { assigneeLabel } from "@/lib/revenue";
export const dynamic = "force-dynamic";
export default async function Page({
  params, searchParams,
}: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const { slug } = await params;
  const sp = await searchParams;
  const plan = await db.plan.findUnique({ where: { slug } });
  if (!plan) notFound();
  const inputConfig = SERVICE_INPUT[slug];
  const [sub, task, deliverables, detailTickets, site] = await Promise.all([
    db.subscription.findUnique({ where: { userId_planId: { userId: user.id, planId: plan!.id } } }),
    db.serviceTask.findFirst({ where: { userId: user.id, service: slug }, orderBy: { updatedAt: "desc" } }),
    db.serviceDeliverable.findMany({ where: { userId: user.id, service: slug }, orderBy: { createdAt: "desc" } }),
    // The client's own detail submissions for this service (support
    // mechanism) + team replies — shown in the timeline below.
    inputConfig
      ? db.supportTicket.findMany({
          where: { userId: user.id, subject: serviceInputSubject(slug) },
          orderBy: { createdAt: "desc" },
          take: 10,
          include: { replies: { orderBy: { createdAt: "asc" } } },
        })
      : Promise.resolve([]),
    db.site.findFirst({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      select: { name: true, phone: true, whatsapp: true },
    }),
  ]);
  // Prefill only from real stored details — never invent a value.
  const cleanPhone = (v?: string | null) => (v && !/x/i.test(v) ? v : "");
  const prefill: Record<string, string> = {
    number: cleanPhone(site?.whatsapp) || cleanPhone(user.phone),
    displayName: site?.name ?? "",
    phone: cleanPhone(site?.phone) || cleanPhone(user.phone),
  };
  // Status timeline from real records only: plan start, team status,
  // deliverables, the client's detail submissions and team replies.
  const timeline: { at: Date; title: string; detail?: string }[] = [
    ...(sub ? [{ at: sub.createdAt, title: `${plan!.name} plan started` }] : []),
    ...(task
      ? [{ at: task.updatedAt, title: `Team status: ${label(TASK_LABEL, task.status)}`, detail: task.note || undefined }]
      : []),
    ...deliverables.map((d) => ({
      at: d.createdAt,
      title: d.title,
      detail: label(DELIVERABLE_LABEL, d.status),
    })),
    ...detailTickets.flatMap((t) => [
      { at: t.createdAt, title: "You sent your details", detail: t.body },
      ...t.replies.map((r) => ({
        at: r.createdAt,
        title: r.authorRole === "ADMIN" ? "Our team replied" : "You replied",
        detail: r.body,
      })),
    ]),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 20);
  const active = isActive(sub);
  const state = subState(sub);
  const waiting = deliverables.filter((d) => d.status === "WAITING_APPROVAL");
  // Real preview field first; note-pasted link is the legacy fallback.
  // Never invent a preview that is not attached.
  const previewUrl = (d: { previewUrl: string; note: string }) =>
    d.previewUrl || d.note.match(/https?:\/\/[^\s)]+/)?.[0].replace(/[.,;]+$/, "");
  const grace = inGrace(sub);
  const statusBadge = grace ? <Badge tone="pending">Active · renew soon</Badge>
    : active ? <Badge tone="active"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />Active</Badge>
    : state === "expired" ? <Badge tone="expired">Expired</Badge>
    : state === "pending-payment" ? <Badge tone="pending">Pending payment</Badge>
    : state === "cancelled" ? <Badge>Cancelled</Badge>
    : <Badge>Not purchased</Badge>;
  return (
    <div className="rise">
      <Link href="/dashboard" className="text-note font-semibold text-accent-deep hover:underline">← Dashboard</Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
        <div>
          <h1 className="display-md">{plan!.name}</h1>
          <p className="mt-1.5 max-w-xl text-body leading-relaxed text-ink-soft">{plan!.tagline}</p>
        </div>
        {statusBadge}
      </div>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-4"><Notice tone="ok">{sp.notice}</Notice></div>}
      {grace && sub?.graceUntil && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-warn/40 bg-warn-soft px-5 py-4" role="status">
          <p className="min-w-0 flex-1 text-body leading-relaxed text-warn">
            <strong>Renew soon:</strong> your period ended on {fmtDate(sub.currentPeriodEnd)}, but {plan!.name} stays on until {fmtDate(sub.graceUntil)}. Renew before then so nothing pauses.
          </p>
          <Link href={`/checkout?plan=${plan!.slug}&billing=${sub.billing}`} className={buttonVariants({ size: "sm" })}>
            Renew now <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
      )}

      {/* Honest connection state for this service (P0-2): shown whether
          purchased or not, so "automatic" is never implied while an
          integration is off. */}
      <IntegrationStatus slug={slug} />

      {active ? (
        <>
          <section className="panel mt-4 overflow-hidden">
            <h2 className="border-b border-line px-5 py-3.5 text-body font-semibold tracking-tight">Service status</h2>
            <dl className="grid divide-line sm:grid-cols-3 sm:divide-x">
              <div className="px-5 py-4">
                <dt className="text-xs font-medium text-ink-soft">Team progress</dt>
                <dd className="mt-1 text-body font-semibold">{label(TASK_LABEL, task?.status || "SETUP")}</dd>
                <dd aria-hidden className="mt-2.5 flex items-center gap-1">
                  {["SETUP", "IN_PROGRESS", "WAITING_CLIENT", "LIVE"].map((stage, i) => {
                    const current = ["SETUP", "IN_PROGRESS", "WAITING_CLIENT", "LIVE"].indexOf(task?.status || "SETUP");
                    return (
                      <span key={stage} className="flex flex-1 items-center gap-1 last:flex-none">
                        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${i < current ? "bg-success" : i === current ? "bg-accent ring-4 ring-accent-soft" : "bg-line"}`} />
                        {i < 3 && <span className={`h-0.5 flex-1 rounded-full ${i < current ? "bg-success" : "bg-line"}`} />}
                      </span>
                    );
                  })}
                </dd>
                <dd className="mt-1.5 flex justify-between text-micro text-ink-faint"><span>Setting up</span><span>Live</span></dd>
                {task?.assignee ? <dd className="mt-0.5 text-sm text-ink-soft">with {assigneeLabel(task.assignee)}</dd> : null}
              </div>
              <div className="border-t border-line px-5 py-4 sm:border-t-0">
                <dt className="text-xs font-medium text-ink-soft">Plan</dt>
                <dd className="mt-1 text-body font-semibold">{sub!.billing === "YEARLY" ? "Yearly" : "Monthly"}</dd>
                <dd className="mt-0.5 text-sm text-ink-soft tabular-nums">{grace && sub!.graceUntil ? `period ended ${fmtDate(sub!.currentPeriodEnd)} · stays on until ${fmtDate(sub!.graceUntil)}` : `active until ${fmtDate(sub!.currentPeriodEnd)}${sub!.cancelAtPeriodEnd ? " · cancelled — will not renew" : ""}`}</dd>
              </div>
              <div className="border-t border-line px-5 py-4 sm:border-t-0">
                <dt className="text-xs font-medium text-ink-soft">From our team</dt>
                <dd className="mt-1 text-sm leading-relaxed text-ink-soft">{task?.note || "Our team is setting this up and will update the status here."}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap items-center gap-2 border-t border-line bg-surface-2/60 px-5 py-4">
              <Link href={`/checkout?plan=${plan!.slug}&billing=${sub!.billing}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                Renew / extend
              </Link>
              {sub!.cancelAtPeriodEnd ? (
                <form action={resumeSubscriptionAction}>
                  <input type="hidden" name="plan" value={plan!.slug} />
                  <SubmitButton className="rounded-full border border-line-strong bg-surface text-ink hover:border-accent" pendingLabel="Saving…">Keep my plan</SubmitButton>
                </form>
              ) : (
                // Two-step cancel (same pattern as Orders): opening
                // "Cancel plan" never cancels — the confirm step names
                // the plan and the consequence first.
                <details className="group">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-full px-3 text-sm font-medium text-ink-soft hover:text-danger [&::-webkit-details-marker]:hidden">Cancel plan <span aria-hidden className="ml-1 text-ink-faint">▾</span></summary>
                  <form action={cancelSubscriptionAction} className="mt-2 max-w-sm rounded-xl border border-danger/30 bg-danger-soft/40 p-3">
                    <input type="hidden" name="plan" value={plan!.slug} />
                    <p className="mb-2 text-xs leading-relaxed text-ink-soft">
                      <strong className="font-semibold text-ink">Cancel {plan!.name}?</strong>{" "}
                      {grace && sub!.graceUntil
                        ? `Cancelling stops renewal and ends the grace period — ${plan!.name} stops now instead of staying on until ${fmtDate(sub!.graceUntil)}. Refunds follow the refund policy.`
                        : `Cancelling stops renewal; ${plan!.name} stays active until ${fmtDate(sub!.currentPeriodEnd)}, then stops. Nothing is charged automatically. Refunds follow the refund policy.`}
                    </p>
                    <SubmitButton className="rounded-full border border-line-strong bg-surface text-ink hover:border-danger hover:text-danger" pendingLabel="Cancelling…">Confirm cancellation</SubmitButton>
                    <span className="ml-2 text-xs text-ink-soft">Changed your mind? Close this panel — nothing changes until you confirm. You can also resume later from Orders &amp; invoices.</span>
                  </form>
                </details>
              )}
              <Link href="/dashboard/support" className={buttonVariants({ variant: "ghost", size: "sm" })}>Message our team</Link>
              <p className="w-full text-xs text-ink-soft">Nothing is charged automatically.</p>
            </div>
          </section>

          <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
            {inputConfig && (
              <section className="panel p-5">
                <h2 className="text-body font-semibold tracking-tight">Share your details</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{inputConfig.intro}</p>
                <form action={submitServiceDetailsAction} className="mt-4 space-y-4">
                  <IdemField />
                  <input type="hidden" name="service" value={slug} />
                  {inputConfig.fields.map((field) => (
                    <div key={field.name}>
                      <label htmlFor={`svc-${field.name}`} className="block text-note font-semibold">
                        {field.label}{field.required ? " *" : ""}
                      </label>
                      {field.type === "textarea" ? (
                        <textarea id={`svc-${field.name}`} name={field.name} rows={3}
                          required={field.required} maxLength={field.maxLength}
                          defaultValue={prefill[field.name] ?? ""}
                          className={`${inputCls} mt-1.5`} placeholder={field.placeholder} />
                      ) : field.type === "select" ? (
                        <select id={`svc-${field.name}`} name={field.name}
                          required={field.required} className={`${inputCls} mt-1.5`} defaultValue="">
                          <option value="" disabled>Choose one</option>
                          {field.options?.map((o) => <option key={o} value={o}>{o}</option>)}
                        </select>
                      ) : (
                        <input id={`svc-${field.name}`} name={field.name}
                          type={field.type === "number" ? "number" : field.type}
                          inputMode={field.type === "tel" ? "tel" : field.type === "number" ? "numeric" : undefined}
                          min={field.type === "number" ? 100 : undefined}
                          max={field.type === "number" ? 1000000 : undefined}
                          required={field.required} maxLength={field.maxLength}
                          defaultValue={prefill[field.name] ?? ""}
                          className={`${inputCls} mt-1.5`} placeholder={field.placeholder} />
                      )}
                      {field.hint && <p className="mt-1 text-xs text-ink-soft">{field.hint}</p>}
                    </div>
                  ))}
                  <div>
                    <label htmlFor="svc-note" className="block text-note font-semibold">
                      Anything else for our team
                    </label>
                    <textarea id="svc-note" name="note" rows={2} maxLength={1000}
                      className={`${inputCls} mt-1.5`} placeholder="Optional" />
                  </div>
                  <SubmitButton className="w-full rounded-full" pendingLabel="Sending…">
                    Send details to our team
                  </SubmitButton>
                  <p className="text-xs leading-relaxed text-ink-soft">
                    Sent details and our team&apos;s replies appear in the timeline
                    {inputConfig ? " and in Support" : ""}. You can send updated details any time.
                  </p>
                </form>
              </section>
            )}

            <section className="panel overflow-hidden">
              <h2 className="border-b border-line px-5 py-3.5 text-body font-semibold tracking-tight">
                Status timeline
              </h2>
              {timeline.length ? (
                <ol className="px-5 py-4">
                  {timeline.map((event, i) => (
                    <li key={`${event.at.toISOString()}-${i}`} className="relative flex gap-3 pb-4 last:pb-0">
                      {i < timeline.length - 1 && (
                        <span aria-hidden className="absolute top-3 left-[5px] h-full w-px bg-line" />
                      )}
                      <span aria-hidden className="relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2 border-accent bg-surface" />
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold">
                          {event.title}
                          <span className="text-xs font-normal text-ink-faint tabular-nums">{fmtDate(event.at)}</span>
                        </p>
                        {event.detail && (
                          <p className="mt-0.5 text-sm leading-relaxed whitespace-pre-wrap text-ink-soft">{event.detail}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                  <p className="min-w-0 flex-1 text-sm text-ink-soft">No updates yet — team updates will appear here.</p>
                  <Link href="/dashboard/support" className="inline-flex min-h-11 items-center rounded-lg border border-line-strong px-3 text-note font-semibold text-accent-deep">Message our team</Link>
                </div>
              )}
            </section>
          </div>

          <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
            <section className="panel p-5">
              <h2 className="text-body font-semibold tracking-tight">What is included</h2>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-ink-soft">
                {plan!.deliverables.split("\n").filter(Boolean).map((x) => (
                  <li key={x} className={`flex gap-2.5 ${x.startsWith("Not included:") ? "text-ink-faint" : ""}`}>
                  {x.startsWith("Not included:")
                    ? <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-danger-soft"><X size={11} className="text-danger" aria-hidden /></span>
                    : <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-accent-soft"><Check size={11} className="text-accent-deep" aria-hidden /></span>}
                  {x}
                </li>
                ))}
              </ul>
            </section>

            <section className="panel overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
                <h2 className="text-body font-semibold tracking-tight">Deliverables</h2>
                {waiting.length > 0 && <Badge tone="pending">{waiting.length} waiting for your approval</Badge>}
              </div>
              {deliverables.length > 0 && (() => {
                const approved = deliverables.filter((d) => d.status === "APPROVED" || d.status === "DELIVERED").length;
                const pct = Math.round((approved / deliverables.length) * 100);
                return (
                  <div className="border-b border-line px-5 py-3">
                    <div className="flex items-baseline justify-between gap-2 text-xs text-ink-soft tabular-nums">
                      <span>{approved} of {deliverables.length} approved</span>
                      <span className="font-semibold text-ink">{pct}%</span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-paper-deep" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Deliverables approved">
                      <div className="h-full rounded-full bg-success transition-[width]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })()}
              {deliverables.length ? (
                <ul className="divide-y divide-line px-5">
                  {deliverables.map((d) => (
                    <li key={d.id} className="py-4">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                        {d.title}
                        <Badge tone={d.status === "WAITING_APPROVAL" ? "pending" : d.status === "APPROVED" || d.status === "DELIVERED" ? "active" : "neutral"}>
                          {label(DELIVERABLE_LABEL, d.status)}
                        </Badge>
                        <span className="ml-auto text-xs font-normal text-ink-faint tabular-nums">{fmtDate(d.createdAt)}</span>
                      </p>
                      {d.note && <p className="mt-1 text-sm leading-relaxed text-ink-soft">{d.note}</p>}
                      {d.status !== "WAITING_APPROVAL" && previewUrl(d) && (
                        <a href={previewUrl(d)} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-deep underline underline-offset-2">
                          Preview the work <ExternalLink size={13} aria-hidden />
                        </a>
                      )}
                      {d.status === "WAITING_APPROVAL" && (
                        <div className="mt-3 rounded-xl border border-accent/25 bg-accent-soft/50 p-3.5">
                          <p className="text-sm font-semibold">Review before you approve</p>
                          {previewUrl(d) ? (
                            <>
                              <a href={previewUrl(d)} target="_blank" rel="noreferrer" className={`${buttonVariants({ size: "sm" })} mt-2`}>
                                Preview the work <ExternalLink size={13} aria-hidden />
                              </a>
                              <p className="mt-2 text-sm leading-relaxed text-ink-soft">Open the preview, check it, then approve or request changes below.</p>
                            </>
                          ) : (
                            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                              {d.note
                                ? "No preview link is attached to this item — the note above is the full update from our team."
                                : "Our team has not added a description or preview link yet."}{" "}
                              <Link href="/dashboard/support" className="font-semibold text-accent-deep underline underline-offset-2">Ask our team for a preview</Link>{" "}
                              before approving if you need to see the work first.
                            </p>
                          )}
                        </div>
                      )}
                      {d.status === "WAITING_APPROVAL" && (
                        <form action={approveDeliverableAction} className="mt-3 flex flex-wrap items-end gap-2 rounded-xl border border-line bg-surface-2/60 p-3">
                          <input type="hidden" name="id" value={d.id} />
                          <div className="min-w-0 flex-1 basis-52">
                            <label htmlFor={`note-${d.id}`} className="block text-xs font-semibold text-ink-soft">Note for our team (optional)</label>
                            <input id={`note-${d.id}`} name="note" className={`${inputCls} mt-1 py-2`} placeholder="Anything to change?" />
                          </div>
                          <SubmitButton name="decision" value="APPROVE" className="rounded-full" pendingLabel="Saving…">Approve</SubmitButton>
                          <button name="decision" value="CHANGES" className={buttonVariants({ variant: "outline", size: "md" })}>Request changes</button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                  <p className="min-w-0 flex-1 text-sm text-ink-soft">Nothing yet — team work appears here for your approval first.</p>
                  <Link href="/dashboard/support" className="inline-flex min-h-11 items-center rounded-lg border border-line-strong px-3 text-note font-semibold text-accent-deep">Message our team</Link>
                </div>
              )}
            </section>
          </div>
        </>
      ) : (
        <section className="panel mt-4 overflow-hidden lg:grid lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold tracking-tight">
              {state === "expired" ? "Your plan has ended" : state === "pending-payment" ? "Payment pending" : "Not purchased yet"}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
              {state === "expired" && sub
                ? `It ended on ${fmtDate(sub.currentPeriodEnd)}. Renew to restart ${plan!.name}.`
                : plan!.description}
            </p>
            <ul className="mt-5 grid gap-x-6 gap-y-2.5 text-sm leading-relaxed text-ink-soft sm:grid-cols-2">
              {plan!.deliverables.split("\n").filter(Boolean).map((x) => (
                <li key={x} className={`flex gap-2.5 ${x.startsWith("Not included:") ? "text-ink-faint" : ""}`}>
                  {x.startsWith("Not included:")
                    ? <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-danger-soft"><X size={11} className="text-danger" aria-hidden /></span>
                    : <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-accent-soft"><Check size={11} className="text-accent-deep" aria-hidden /></span>}
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <div className="band-ink flex flex-col justify-center p-5 sm:p-6">
            <MetaLabel as="p" className="text-accent-border">{plan!.name}</MetaLabel>
            <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">
              {sub?.billing === "YEARLY" ? <>{rupees(plan!.yearlyPaise)}<span className="text-base font-normal text-line-strong">/year</span></> : <>{rupees(plan!.monthlyPaise)}<span className="text-base font-normal text-line-strong">/month</span></>}
            </p>
            {plan!.active ? (
              <Link href={`/checkout?plan=${plan!.slug}&billing=${sub?.billing ?? "MONTHLY"}`} className={`${buttonVariants({ size: "md" })} mt-5 w-full tabular-nums`}>
                {state === "expired" || state === "cancelled" ? "Renew" : "Upgrade"} to {plan!.name} · {sub?.billing === "YEARLY" ? `${rupees(plan!.yearlyPaise)}/year` : `${rupees(plan!.monthlyPaise)}/month`} <ArrowRight size={15} aria-hidden />
              </Link>
            ) : (
              <p className="mt-5 text-sm">This plan is not available for new purchase right now. <Link href="/contact" className="font-semibold text-white underline tap-inline underline-offset-2">Talk to us</Link></p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { randomUUID } from "crypto";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, normalizeRole } from "@/lib/rbac";
import { rupees } from "@/lib/catalog";
import { label, ORDER_LABEL, INVOICE_LABEL, fmtDate } from "@/lib/status";
import {
  adminLeadStatusAction, adminConvertLeadAction, adminOrderAction,
} from "@/lib/pdf-actions";
import { Badge, Notice, Table, Th, Td, inputCls, btnGhost, btnCls, MetaLabel } from "@/components/ui";
import { StepUpField } from "@/components/step-up-field";
import { ConfirmButton } from "@/components/admin-confirm";
import { AssigneeSelect, loadAssignableStaff } from "@/components/assignee-select";
import { Breadcrumb } from "@/components/breadcrumb";
import { assigneeLabel, interestLabel } from "@/lib/revenue";
import { emailConfigured } from "@/lib/integrations";
import { leadScore, leadStaleDays } from "@/lib/workflow";
import { ScorePill } from "@/components/workflow-bits";

export const metadata = { title: "Lead — AgentLuice Admin" };
export const dynamic = "force-dynamic";

const sel = "max-w-full min-w-0 min-h-10 max-sm:min-h-11 rounded-lg border border-line-strong bg-surface px-2 py-1 text-note font-medium";
const h2 = "flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-body font-semibold tracking-tight";
const LEAD_PILL: Record<string, string> = {
  NEW: "bg-warn-soft text-warn",
  CONTACTED: "bg-accent-soft text-accent-deep",
  QUALIFIED: "bg-paper-deep text-ink-soft",
  PROPOSAL: "bg-accent-soft text-accent-deep",
  CONVERTED: "bg-success-soft text-success",
  LOST: "bg-danger-soft text-danger",
};
// Radio pills: checked state plus a visible keyboard focus ring on the
// label (the input itself is sr-only) — C-14.
const pillCls = "inline-flex min-h-10 max-sm:min-h-11 cursor-pointer items-center rounded-full border border-line-strong bg-surface px-2.5 py-0.5 text-note font-medium has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent has-[:focus-visible]:ring-offset-2";
const STATUSES: [string, string][] = [
  ["NEW", "New"], ["CONTACTED", "Contacted"], ["QUALIFIED", "Qualified"],
  ["PROPOSAL", "Proposal sent"], ["LOST", "Lost"],
];
const METHODS: [string, string][] = [
  ["UPI", "UPI"], ["BANK_TRANSFER", "Bank transfer"], ["CASH", "Cash"],
  ["CARD_OFFLINE", "Card (offline)"], ["OTHER", "Other"],
];
const methodLabel = (m: string) =>
  METHODS.find(([v]) => v === m)?.[1] ?? m.replaceAll("_", " ").toLowerCase();

export default async function LeadDetail({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const admin = await requirePermission("leads:view");
  const { id } = await params;
  const sp = await searchParams;
  const role = normalizeRole(admin.role);
  const lead = await db.lead.findUnique({ where: { id } });
  if (!lead) notFound();
  const back = `/admin/crm/leads/${lead!.id}`;
  const [orders, plans, staff, events, linkedUser] = await Promise.all([
    db.order.findMany({
      where: { leadId: lead!.id }, orderBy: { createdAt: "desc" },
      include: { invoice: true },
    }),
    db.plan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    loadAssignableStaff("leads:edit"),
    db.auditLog.findMany({
      where: { detail: lead!.id }, orderBy: { createdAt: "asc" }, take: 100,
      select: { action: true, actor: true, createdAt: true },
    }),
    lead!.userId
      ? db.user.findUnique({
          where: { id: lead!.userId },
          select: { id: true, name: true, email: true, role: true, emailVerifiedAt: true },
        })
      : Promise.resolve(null),
  ]);
  const pendingOrder = orders.find((o) => o.status === "PENDING_PAYMENT");
  const paidOrder = orders.find((o) => o.status === "PAID");
  const canConvert = ["OWNER", "ADMIN"].includes(role);
  const canMarkPaid = can(role, "refunds:approve");
  const canEditLead = can(role, "leads:edit");
  const lastTouch = events.filter((e) => e.action === "lead-update").at(-1)?.createdAt;
  const score = leadScore(lead!, new Date(), lastTouch);
  const staleDays = leadStaleDays(lead!, new Date(), lastTouch);
  const overdue = lead!.followUpAt && lead!.followUpAt < new Date()
    && !["CONVERTED", "LOST"].includes(lead!.status);
  const timeline = [
    { at: lead!.createdAt, text: `Lead created (${lead!.source})` },
    ...events.map((e) => ({
      at: e.createdAt,
      text: `${e.action.replaceAll("-", " ")} · ${assigneeLabel(e.actor)}`,
    })),
    ...orders.map((o) => ({
      at: o.createdAt,
      text: `Order ${o.itemName} · ${rupees(o.amountPaise)} · ${label(ORDER_LABEL, o.status)}${o.invoice ? ` · invoice ${o.invoice.number}` : ""}`,
    })),
    ...(lead!.convertedAt
      ? [{ at: lead!.convertedAt, text: "Converted — payment confirmed" }] : []),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());

  return (
    <div className="rise min-w-0 max-w-full">
      <div className="mt-1 border-b border-line pb-2">
        <Breadcrumb items={[["Admin", "/admin"], ["CRM · Leads", "/admin/crm?tab=leads"], [lead!.name]]} />
        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          <h1 className="display-md">{lead!.name}</h1>
          <Badge className={LEAD_PILL[lead!.status] ?? ""}>
            {lead!.status.charAt(0) + lead!.status.slice(1).toLowerCase()}
          </Badge>
          {lead!.interest && <Badge>{interestLabel(lead!.interest)}</Badge>}
          <ScorePill label="Lead score" score={score} />
          {staleDays !== null && (
            <span className="inline-flex items-center rounded-full bg-danger-soft px-2 py-0.5 text-micro font-bold text-danger">
              No follow-up for {staleDays} days
            </span>
          )}
          {overdue && (
            <span className="inline-flex items-center rounded-full bg-danger-soft px-2 py-0.5 text-micro font-bold text-danger">
              Follow-up overdue · {fmtDate(lead!.followUpAt!)}
            </span>
          )}
        </div>
        <p className="mt-0.5 text-note text-ink-soft">
          {lead!.business ? `${lead!.business} · ` : ""}
          {lead!.source} · {fmtDate(lead!.createdAt)}
          {lead!.convertedAt ? ` · Converted ${fmtDate(lead!.convertedAt)}` : ""}
          {lead!.assignee ? ` · Assigned to ${assigneeLabel(lead!.assignee)}` : " · Unassigned"}
          {lead!.phone ? ` · ${lead!.phone}` : ""} · {lead!.email}
        </p>
        <p className="mt-0.5 text-xs text-ink-faint">Lead score {score.score}/100 — {score.reasons.join(" · ")}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {lead!.phone && (
            <>
              <a href={`https://wa.me/${lead!.phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer"
                className="inline-flex min-h-10 max-sm:min-h-11 items-center rounded-full bg-success px-3 py-1 text-note font-semibold text-white hover:bg-success/90">
                WhatsApp
              </a>
              <a href={`tel:${lead!.phone}`}
                className="inline-flex min-h-10 max-sm:min-h-11 items-center rounded-full border border-line-strong bg-surface px-3 py-1 text-note font-semibold hover:border-accent hover:text-accent-deep">
                Call
              </a>
            </>
          )}
          <a href={`mailto:${lead!.email}`}
            className="inline-flex min-h-10 max-sm:min-h-11 items-center rounded-full border border-line-strong bg-surface px-3 py-1 text-note font-semibold hover:border-accent hover:text-accent-deep">
            Email
          </a>
          {linkedUser && (
            <Link href={`/admin/clients/${linkedUser.id}`}
              className="inline-flex min-h-10 max-sm:min-h-11 items-center rounded-full border border-accent bg-surface px-3 py-1 text-note font-semibold text-accent-deep hover:underline">
              Client profile: {linkedUser.name}
            </Link>
          )}
        </div>
      </div>
      {sp.error && <div className="mt-2"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-2"><Notice>{sp.notice}</Notice></div>}

      <div className="mt-2 grid min-w-0 gap-2 lg:grid-cols-2">
        {/* Next action. Phone order = decision order: an actionable
            Convert panel comes first; when Convert is explanation-only
            (non Owner/Admin) Next action stays first. Enquiry details
            always come before the timeline. */}
        <section className={`panel min-w-0 p-2.5 ${canConvert || pendingOrder || lead!.status === "CONVERTED" ? "order-2 lg:order-none" : "order-1 lg:order-none"}`} aria-label="Next action">
          <h2 className={h2}>Next action</h2>
          {canEditLead ? (
            <form action={adminLeadStatusAction} className="mt-2 space-y-2">
              <input type="hidden" name="id" value={lead!.id} />
              <input type="hidden" name="back" value={back} />
              {lead!.status === "CONVERTED" && <input type="hidden" name="status" value="CONVERTED" />}
              <fieldset>
                <MetaLabel className="text-ink-soft">Status</MetaLabel>
                <div className="mt-1 flex flex-wrap gap-1">
                  {lead!.status !== "CONVERTED" && STATUSES.map(([value, text]) => (
                    <label key={value} className={pillCls}>
                      <input type="radio" name="status" value={value}
                        defaultChecked={lead!.status === value} className="sr-only" />
                      {text}
                    </label>
                  ))}
                  {lead!.status === "CONVERTED" && (
                    <span className="inline-flex min-h-10 max-sm:min-h-11 items-center rounded-full bg-success-soft px-2.5 py-0.5 text-note font-semibold text-success">
                      Converted (paid order)
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-ink-soft">
                  Converted is set only by a paid order — use Convert to client, never a status pick.
                </p>
              </fieldset>
              <div className="flex flex-wrap items-end gap-1.5">
                <div>
                  <MetaLabel as="label" htmlFor="lead-followup" className="block text-ink-soft">Follow-up date</MetaLabel>
                  <input id="lead-followup" name="followUpAt" type="date"
                    defaultValue={lead!.followUpAt ? lead!.followUpAt.toISOString().slice(0, 10) : ""}
                    className={`${inputCls} mt-1 w-40 py-1.5 text-note max-sm:min-h-11`} />
                </div>
                <div className="min-w-0 flex-1 basis-48">
                  <MetaLabel as="label" htmlFor="lead-assignee" className="block text-ink-soft">Assignee</MetaLabel>
                  <AssigneeSelect staff={staff} value={lead!.assignee} id="lead-assignee"
                    className={`${sel} mt-1 w-full`} />
                </div>
                <div>
                  <MetaLabel as="label" htmlFor="lead-source" className="block text-ink-soft">Source</MetaLabel>
                  <input id="lead-source" name="source" defaultValue={lead!.source}
                    className={`${inputCls} mt-1 w-32 py-1.5 text-note max-sm:min-h-11`} />
                </div>
              </div>
              <div>
                <MetaLabel as="label" htmlFor="lead-notes" className="block text-ink-soft">Notes</MetaLabel>
                <textarea id="lead-notes" name="notes" defaultValue={lead!.notes} rows={3}
                  placeholder="What was discussed, what happens next"
                  className={`${inputCls} mt-1 w-full py-1.5 text-note max-sm:min-h-11`} />
              </div>
              <button className={btnCls}>Save next action</button>
            </form>
          ) : (
            <p className="mt-2 text-note text-ink-soft">
              {lead!.followUpAt ? `Follow up ${fmtDate(lead!.followUpAt)}.` : "No follow-up date set."}
              {lead!.notes ? ` ${lead!.notes}` : ""}
            </p>
          )}
        </section>

        {/* Convert / order state */}
        <section className={`panel min-w-0 p-2.5 ${canConvert || pendingOrder || lead!.status === "CONVERTED" ? "order-1 lg:order-none" : "order-2 lg:order-none"}`} aria-label="Convert to client">
          <h2 className={h2}>Convert to client</h2>
          {lead!.status === "CONVERTED" ? (
            <div className="mt-2 space-y-1.5 text-note">
              <p>
                Converted{lead!.convertedAt ? ` on ${fmtDate(lead!.convertedAt)}` : ""}.
                {paidOrder && <> {paidOrder.itemName} · {rupees(paidOrder.amountPaise)} paid
                  {paidOrder.paymentMethod ? ` via ${methodLabel(paidOrder.paymentMethod)}` : ""}
                  {paidOrder.invoice ? ` · invoice ${paidOrder.invoice.number}` : ""}.</>}
              </p>
              {linkedUser && (
                <p><Link href={`/admin/clients/${linkedUser.id}`}
                  className="inline-flex min-h-11 items-center font-semibold text-accent-deep hover:underline sm:min-h-0">
                  Open client profile for renewals and new orders
                </Link></p>
              )}
            </div>
          ) : pendingOrder ? (
            <div className="mt-2 space-y-2 text-note">
              <p>
                Client account {linkedUser ? "linked" : "created"} and invoice{" "}
                <span className="font-mono">{pendingOrder.invoice?.number ?? "—"}</span> raised for{" "}
                {pendingOrder.itemName} ({rupees(pendingOrder.amountPaise)},{" "}
                {pendingOrder.billing.toLowerCase()}). This lead becomes Converted only
                when payment is confirmed below.
              </p>
              {!emailConfigured() && !linkedUser?.emailVerifiedAt && (
                <p className="rounded-lg border border-warn/40 bg-warn-soft px-2.5 py-2 text-xs text-warn">
                  Email is not connected, so no claim link was sent to the client.
                  The Owner/Admin can set a temporary password from Admin → Users and share it manually.
                </p>
              )}
              {canMarkPaid ? (
                <form action={adminOrderAction} className="flex flex-wrap items-end gap-1.5">
                  <input type="hidden" name="orderId" value={pendingOrder.id} />
                  <input type="hidden" name="back" value={back} />
                  <div>
                    <MetaLabel as="label" htmlFor="pending-method" className="block text-ink-soft">Paid via</MetaLabel>
                    <select id="pending-method" name="paymentMethod" className={`${sel} mt-1`}>
                      {METHODS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                    </select>
                  </div>
                  <div className="min-w-0 flex-1 basis-40">
                    <MetaLabel as="label" htmlFor="pending-ref" className="block text-ink-soft">Payment reference</MetaLabel>
                    <input id="pending-ref" name="paymentReference" placeholder="UTR number"
                      className={`${inputCls} mt-1 w-full py-1.5 text-note max-sm:min-h-11`} />
                  </div>
                  <div>
                    <MetaLabel as="label" htmlFor="pending-date" className="block text-ink-soft">Paid on</MetaLabel>
                    <input id="pending-date" name="paidAt" type="date"
                      className={`${inputCls} mt-1 w-40 py-1.5 text-note max-sm:min-h-11`} />
                  </div>
                  <StepUpField id="stepup-pending-markpaid" />
                  <button name="action" value="MARK_PAID" className={btnCls}>Mark paid &amp; activate</button>
                </form>
              ) : (
                <p className="text-ink-soft">Marking paid needs a finance-approved role (Owner, Admin or Finance).</p>
              )}
              {can(role, "orders:edit") && (
                <form action={adminOrderAction}>
                  <input type="hidden" name="orderId" value={pendingOrder.id} />
                  <input type="hidden" name="back" value={back} />
                  <ConfirmButton name="action" value="CANCEL" className={btnGhost}
                    message={`Cancel the pending order ${pendingOrder.itemName} (${rupees(pendingOrder.amountPaise)}) and void its invoice? The client account stays.`}>
                    Cancel pending order
                  </ConfirmButton>
                </form>
              )}
            </div>
          ) : canConvert ? (
            <form action={adminConvertLeadAction} className="mt-2 space-y-2 [&:has(input[value=PENDING]:checked)_.paid-only]:pointer-events-none [&:has(input[value=PENDING]:checked)_.paid-only]:opacity-50">
              <input type="hidden" name="id" value={lead!.id} />
              <input type="hidden" name="idem" value={randomUUID()} />
              <div className="flex flex-wrap items-end gap-1.5">
                <div className="min-w-0 flex-1 basis-56">
                  <MetaLabel as="label" htmlFor="convert-plan" className="block text-ink-soft">Plan (catalogue price)</MetaLabel>
                  <select id="convert-plan" name="plan" className={`${sel} mt-1 w-full`} required>
                    {plans.map((pl) => (
                      <option key={pl.slug} value={pl.slug}>
                        {pl.name} — {rupees(pl.monthlyPaise)}/mo
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <MetaLabel as="label" htmlFor="convert-billing" className="block text-ink-soft">Billing</MetaLabel>
                  <select id="convert-billing" name="billing" className={`${sel} mt-1`}>
                    <option value="MONTHLY">Monthly</option>
                    <option value="YEARLY">Yearly</option>
                  </select>
                </div>
              </div>
              <fieldset>
                <MetaLabel className="text-ink-soft">Payment</MetaLabel>
                <div className="mt-1 flex flex-wrap gap-1">
                  <label className={pillCls}>
                    <input type="radio" name="paymentMode" value="PAID_OFFLINE" className="sr-only" />
                    Paid offline
                  </label>
                  <label className={pillCls}>
                    <input type="radio" name="paymentMode" value="PENDING" defaultChecked className="sr-only" />
                    Payment pending
                  </label>
                </div>
                <p className="mt-1 text-xs text-ink-soft">
                  Paid offline records the money and activates the service now.
                  Payment pending raises the invoice only; the lead converts when payment is confirmed.
                </p>
              </fieldset>
              <p className="text-xs text-ink-soft">
                Invoice total is exactly the plan price shown for the billing period you pick — nothing else is added in this form.
                The three fields below are used only for Paid offline; they are ignored for Payment pending.
              </p>
              <div className="paid-only flex flex-wrap items-end gap-1.5">
                <div>
                  <MetaLabel as="label" htmlFor="convert-method" className="block text-ink-soft">Paid via</MetaLabel>
                  <select id="convert-method" name="paymentMethod" className={`${sel} mt-1`}>
                    {METHODS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                  </select>
                </div>
                <div className="min-w-0 flex-1 basis-40">
                  <MetaLabel as="label" htmlFor="convert-ref" className="block text-ink-soft">Payment reference</MetaLabel>
                  <input id="convert-ref" name="paymentReference" placeholder="UTR number"
                    className={`${inputCls} mt-1 w-full py-1.5 text-note max-sm:min-h-11`} />
                </div>
                <div>
                  <MetaLabel as="label" htmlFor="convert-date" className="block text-ink-soft">Paid on</MetaLabel>
                  <input id="convert-date" name="paidAt" type="date"
                    className={`${inputCls} mt-1 w-40 py-1.5 text-note max-sm:min-h-11`} />
                </div>
              </div>
              {emailConfigured() ? (
                <p className="text-xs text-ink-soft">
                  The client account is created with a password nobody on the team knows;
                  a single-use claim link is emailed to {lead!.email} so the client sets their own password.
                  An existing client account with this email is linked instead.
                </p>
              ) : (
                <p className="rounded-lg border border-warn/40 bg-warn-soft px-2.5 py-2 text-xs text-warn">
                  Email is not connected, so <strong>no claim link will be sent</strong> and the client
                  cannot set a password yet. The account is still created with a password nobody on
                  the team knows. To give access now, the Owner/Admin sets a temporary password from
                  Admin → Users and shares it with the client manually; otherwise the client uses
                  Forgot password once email is connected. An existing client account with this
                  email is linked instead.
                </p>
              )}
              <div className="flex flex-wrap items-center gap-1.5">
                <StepUpField id="stepup-convert" />
                <button className={btnCls}>Convert to client</button>
              </div>
            </form>
          ) : (
            <p className="mt-2 text-note text-ink-soft">
              Conversion creates a client account, so only the Owner or an Admin can run it.
              Keep working this lead here and ask them to convert from this page when the deal closes.
            </p>
          )}
        </section>
        <section className="panel order-3 min-w-0 p-2.5 lg:order-none" aria-label="Enquiry">
          <h2 className={h2}>Enquiry</h2>
          <dl className="mt-2 space-y-1 text-note">
            <div className="flex flex-wrap gap-x-2"><dt className="font-semibold text-ink-soft">Interest</dt><dd>{interestLabel(lead!.interest)}</dd></div>
            {lead!.business && <div className="flex flex-wrap gap-x-2"><dt className="font-semibold text-ink-soft">Business</dt><dd>{lead!.business}</dd></div>}
            <div className="flex flex-wrap gap-x-2"><dt className="font-semibold text-ink-soft">Source</dt><dd>{lead!.source}</dd></div>
          </dl>
          <p className="mt-2 whitespace-pre-wrap text-note text-ink-soft">
            {lead!.message || "No message with this enquiry."}
          </p>
          {lead!.notes && (
            <p className="mt-2 border-t border-line pt-2 text-note">
              <span className="font-semibold text-ink-soft">Team notes: </span>{lead!.notes}
            </p>
          )}
        </section>

        <section className="panel order-4 min-w-0 p-2.5 lg:order-none" aria-label="Timeline">
          <h2 className={h2}>Timeline</h2>
          <ol className="mt-2 space-y-1 border-l border-line pl-3 text-note text-ink-soft">
            {timeline.map((t, i) => (
              <li key={i}>{fmtDate(t.at)} · {t.text}</li>
            ))}
            {lead!.followUpAt && !["CONVERTED", "LOST"].includes(lead!.status) && (
              <li>Follow-up due {fmtDate(lead!.followUpAt)}</li>
            )}
          </ol>
        </section>
      </div>

      {orders.length > 0 && (
        <section className="panel mt-2 min-w-0 p-2.5 lg:col-span-2" aria-label="Orders from this lead">
          <h2 className={h2}>Orders from this lead</h2>
          <Table className="mt-1.5 text-note leading-snug [&_td]:py-1 [&_th]:py-1">
            <thead><tr><Th>Item</Th><Th className="text-right">Amount</Th><Th>Status</Th><Th>Invoice</Th><Th>Payment</Th><Th>Actions</Th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="transition-colors hover:bg-surface-2">
                  <Td>{o.itemName} · {o.billing === "ONE_TIME" ? "One-time" : o.billing.toLowerCase()}
                    <span className="block text-xs text-ink-faint">
                      {fmtDate(o.createdAt)}{o.createdBy ? ` · created by ${assigneeLabel(o.createdBy)}` : ""}
                    </span>
                  </Td>
                  <Td className="text-right font-semibold tabular-nums">{rupees(o.amountPaise)}</Td>
                  <Td><Badge tone={o.status === "PAID" ? "active" : o.status === "PENDING_PAYMENT" ? "pending" : "expired"}>
                    {label(ORDER_LABEL, o.status)}
                  </Badge></Td>
                  <Td>{o.invoice ? (
                    <span className="flex flex-wrap items-center gap-x-1.5">
                      <span className="font-mono text-xs">{o.invoice.number}</span>
                      <span className="text-ink-soft">{label(INVOICE_LABEL, o.invoice.status)}</span>
                      {can(role, "invoices:view") && (
                        <a href={`/admin/invoices/${o.invoice.id}`}
                          className="inline-flex min-h-10 max-sm:min-h-11 items-center font-semibold text-accent-deep hover:underline">
                          Invoice PDF
                        </a>
                      )}
                    </span>
                  ) : "—"}</Td>
                  <Td>{o.paidAt ? (
                    <span>{methodLabel(o.paymentMethod || "MANUAL")} · {fmtDate(o.paidAt)}
                      {o.paymentReference && <span className="block break-all text-xs text-ink-faint">{o.paymentReference}</span>}
                    </span>
                  ) : "—"}</Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      {o.status === "PAID" && canMarkPaid && (
                        <form action={adminOrderAction} className="flex flex-wrap items-center gap-1">
                          <input type="hidden" name="orderId" value={o.id} />
                          <input type="hidden" name="back" value={back} />
                          <StepUpField id={`stepup-refund-${o.id}`} />
                          <ConfirmButton name="action" value="REFUND" className={btnGhost}
                            message={`Refund ${o.itemName} (${rupees(o.amountPaise)}) and revoke access? A credit note will be issued. Offline money must be returned through the same channel.`}>
                            Refund &amp; revoke
                          </ConfirmButton>
                        </form>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </section>
      )}
    </div>
  );
}

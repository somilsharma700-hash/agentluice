import Link from "next/link";
import { notFound } from "next/navigation";
import { randomUUID } from "crypto";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, normalizeRole, STAFF_ROLES } from "@/lib/rbac";
import { rupees } from "@/lib/catalog";
import { label, ORDER_LABEL, INVOICE_LABEL, fmtDate } from "@/lib/status";
import {
  adminLeadStatusAction, adminConvertLeadAction, adminOrderAction,
} from "@/lib/pdf-actions";
import { Badge, Notice, Table, Th, Td, inputCls, btnGhost, btnCls, Eyebrow, MetaLabel } from "@/components/ui";
import { StepUpField } from "@/components/step-up-field";
import { ConfirmButton } from "@/components/admin-confirm";

export const metadata = { title: "Lead — AgentLuice Admin" };
export const dynamic = "force-dynamic";

const sel = "max-w-full min-w-0 min-h-10 rounded-lg border border-line-strong bg-surface px-2 py-1 text-[13px] font-medium";
const h2 = "flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-[15px] font-semibold tracking-tight";
const LEAD_PILL: Record<string, string> = {
  NEW: "bg-amber-100 text-amber-800",
  CONTACTED: "bg-blue-100 text-blue-800",
  QUALIFIED: "bg-violet-100 text-violet-800",
  PROPOSAL: "bg-cyan-100 text-cyan-800",
  CONVERTED: "bg-emerald-100 text-emerald-800",
  LOST: "bg-red-100 text-red-700",
};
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
    db.user.findMany({
      where: { role: { in: STAFF_ROLES }, disabled: false },
      orderBy: { name: "asc" },
      select: { name: true, email: true, role: true },
    }),
    db.auditLog.findMany({
      where: { detail: lead!.id }, orderBy: { createdAt: "asc" }, take: 100,
      select: { action: true, actor: true, createdAt: true },
    }),
    lead!.userId
      ? db.user.findUnique({
          where: { id: lead!.userId },
          select: { id: true, name: true, email: true, role: true },
        })
      : Promise.resolve(null),
  ]);
  const pendingOrder = orders.find((o) => o.status === "PENDING_PAYMENT");
  const paidOrder = orders.find((o) => o.status === "PAID");
  const canConvert = ["OWNER", "ADMIN"].includes(role);
  const canMarkPaid = can(role, "refunds:approve");
  const canEditLead = can(role, "leads:edit");
  const overdue = lead!.followUpAt && lead!.followUpAt < new Date()
    && !["CONVERTED", "LOST"].includes(lead!.status);
  const timeline = [
    { at: lead!.createdAt, text: `Lead created (${lead!.source})` },
    ...events.map((e) => ({
      at: e.createdAt,
      text: `${e.action.replaceAll("-", " ")} · ${e.actor}`,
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
        <Eyebrow>
          <Link href="/admin/crm?tab=leads" className="hover:underline">Admin · CRM · Leads</Link> · Lead
        </Eyebrow>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h1 className="display-md">{lead!.name}</h1>
          <Badge className={LEAD_PILL[lead!.status] ?? ""}>
            {lead!.status.charAt(0) + lead!.status.slice(1).toLowerCase()}
          </Badge>
          {lead!.interest && <Badge>{lead!.interest}</Badge>}
          {overdue && (
            <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">
              Follow-up overdue · {fmtDate(lead!.followUpAt!)}
            </span>
          )}
        </div>
        <p className="mt-0.5 text-[13px] text-ink-soft">
          {lead!.business ? `${lead!.business} · ` : ""}
          {lead!.source} · {fmtDate(lead!.createdAt)}
          {lead!.convertedAt ? ` · Converted ${fmtDate(lead!.convertedAt)}` : ""}
          {lead!.assignee ? ` · Assigned to ${lead!.assignee}` : " · Unassigned"}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {lead!.phone && (
            <>
              <a href={`https://wa.me/${lead!.phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer"
                className="inline-flex min-h-10 items-center rounded-full bg-emerald-600 px-3 py-1 text-[13px] font-semibold text-white hover:bg-emerald-700">
                WhatsApp {lead!.phone}
              </a>
              <a href={`tel:${lead!.phone}`}
                className="inline-flex min-h-10 items-center rounded-full border border-line-strong bg-surface px-3 py-1 text-[13px] font-semibold hover:border-accent hover:text-accent-deep">
                Call {lead!.phone}
              </a>
            </>
          )}
          <a href={`mailto:${lead!.email}`}
            className="inline-flex min-h-10 items-center rounded-full border border-line-strong bg-surface px-3 py-1 text-[13px] font-semibold hover:border-accent hover:text-accent-deep">
            Email {lead!.email}
          </a>
          {linkedUser && (
            <Link href={`/admin/clients/${linkedUser.id}`}
              className="inline-flex min-h-10 items-center rounded-full border border-accent bg-surface px-3 py-1 text-[13px] font-semibold text-accent-deep hover:underline">
              Client profile: {linkedUser.name}
            </Link>
          )}
          <Link href="/admin/crm?tab=leads" className={btnGhost}>All leads</Link>
        </div>
      </div>
      {sp.error && <div className="mt-2"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-2"><Notice>{sp.notice}</Notice></div>}

      <div className="mt-2 grid min-w-0 gap-2 lg:grid-cols-2">
        {/* Next action */}
        <section className="panel min-w-0 p-2.5" aria-label="Next action">
          <h2 className={h2}>Next action</h2>
          {canEditLead ? (
            <form action={adminLeadStatusAction} className="mt-2 space-y-2">
              <input type="hidden" name="id" value={lead!.id} />
              <input type="hidden" name="back" value={back} />
              <fieldset>
                <MetaLabel className="text-ink-soft">Status</MetaLabel>
                <div className="mt-1 flex flex-wrap gap-1">
                  {STATUSES.map(([value, text]) => (
                    <label key={value}
                      className="inline-flex min-h-10 cursor-pointer items-center rounded-full border border-line-strong bg-surface px-2.5 py-0.5 text-[13px] font-medium has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-white">
                      <input type="radio" name="status" value={value}
                        defaultChecked={lead!.status === value} className="sr-only" />
                      {text}
                    </label>
                  ))}
                  {lead!.status === "CONVERTED" && (
                    <span className="inline-flex min-h-10 items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-[13px] font-semibold text-emerald-800">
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
                    className={`${inputCls} mt-1 w-40 py-1.5 text-[13px]`} />
                </div>
                <div className="min-w-0 flex-1 basis-48">
                  <MetaLabel as="label" htmlFor="lead-assignee" className="block text-ink-soft">Assignee</MetaLabel>
                  <select id="lead-assignee" name="assignee" defaultValue={lead!.assignee}
                    className={`${sel} mt-1 w-full`}>
                    <option value="">Unassigned</option>
                    {lead!.assignee && !staff.some((s) => s.email === lead!.assignee) && (
                      <option value={lead!.assignee}>{lead!.assignee}</option>
                    )}
                    {staff.map((s) => (
                      <option key={s.email} value={s.email}>{s.name} ({s.role.toLowerCase()})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <MetaLabel as="label" htmlFor="lead-source" className="block text-ink-soft">Source</MetaLabel>
                  <input id="lead-source" name="source" defaultValue={lead!.source}
                    className={`${inputCls} mt-1 w-32 py-1.5 text-[13px]`} />
                </div>
              </div>
              <div>
                <MetaLabel as="label" htmlFor="lead-notes" className="block text-ink-soft">Notes</MetaLabel>
                <textarea id="lead-notes" name="notes" defaultValue={lead!.notes} rows={3}
                  placeholder="What was discussed, what happens next"
                  className={`${inputCls} mt-1 w-full py-1.5 text-[13px]`} />
              </div>
              <button className={btnGhost}>Save next action</button>
            </form>
          ) : (
            <p className="mt-2 text-[13px] text-ink-soft">
              {lead!.followUpAt ? `Follow up ${fmtDate(lead!.followUpAt)}.` : "No follow-up date set."}
              {lead!.notes ? ` ${lead!.notes}` : ""}
            </p>
          )}
        </section>

        {/* Convert / order state */}
        <section className="panel min-w-0 p-2.5" aria-label="Convert to client">
          <h2 className={h2}>Convert to client</h2>
          {lead!.status === "CONVERTED" ? (
            <div className="mt-2 space-y-1.5 text-[13px]">
              <p>
                Converted{lead!.convertedAt ? ` on ${fmtDate(lead!.convertedAt)}` : ""}.
                {paidOrder && <> {paidOrder.itemName} · {rupees(paidOrder.amountPaise)} paid
                  {paidOrder.paymentMethod ? ` via ${methodLabel(paidOrder.paymentMethod)}` : ""}
                  {paidOrder.invoice ? ` · invoice ${paidOrder.invoice.number}` : ""}.</>}
              </p>
              {linkedUser && (
                <p><Link href={`/admin/clients/${linkedUser.id}`}
                  className="font-semibold text-accent-deep hover:underline">
                  Open client profile for renewals and new orders
                </Link></p>
              )}
            </div>
          ) : pendingOrder ? (
            <div className="mt-2 space-y-2 text-[13px]">
              <p>
                Client account {linkedUser ? "linked" : "created"} and invoice{" "}
                <span className="font-mono">{pendingOrder.invoice?.number ?? "—"}</span> raised for{" "}
                {pendingOrder.itemName} ({rupees(pendingOrder.amountPaise)},{" "}
                {pendingOrder.billing.toLowerCase()}). This lead becomes Converted only
                when payment is confirmed below.
              </p>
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
                    <input id="pending-ref" name="paymentReference" placeholder="UTR / transaction id"
                      className={`${inputCls} mt-1 w-full py-1.5 text-[13px]`} />
                  </div>
                  <div>
                    <MetaLabel as="label" htmlFor="pending-date" className="block text-ink-soft">Paid on</MetaLabel>
                    <input id="pending-date" name="paidAt" type="date"
                      className={`${inputCls} mt-1 w-40 py-1.5 text-[13px]`} />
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
            <form action={adminConvertLeadAction} className="mt-2 space-y-2">
              <input type="hidden" name="id" value={lead!.id} />
              <input type="hidden" name="idem" value={randomUUID()} />
              <div className="flex flex-wrap items-end gap-1.5">
                <div className="min-w-0 flex-1 basis-56">
                  <MetaLabel as="label" htmlFor="convert-plan" className="block text-ink-soft">Plan (catalogue price)</MetaLabel>
                  <select id="convert-plan" name="plan" className={`${sel} mt-1 w-full`} required>
                    {plans.map((pl) => (
                      <option key={pl.slug} value={pl.slug}>
                        {pl.name} — {rupees(pl.monthlyPaise)}/month · {rupees(pl.yearlyPaise)}/year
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
                  <label className="inline-flex min-h-10 cursor-pointer items-center rounded-full border border-line-strong bg-surface px-2.5 py-0.5 text-[13px] font-medium has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-white">
                    <input type="radio" name="paymentMode" value="PAID_OFFLINE" defaultChecked className="sr-only" />
                    Paid offline
                  </label>
                  <label className="inline-flex min-h-10 cursor-pointer items-center rounded-full border border-line-strong bg-surface px-2.5 py-0.5 text-[13px] font-medium has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-white">
                    <input type="radio" name="paymentMode" value="PENDING" className="sr-only" />
                    Payment pending
                  </label>
                </div>
                <p className="mt-1 text-xs text-ink-soft">
                  Paid offline records the money and activates the service now.
                  Payment pending raises the invoice only; the lead converts when payment is confirmed.
                </p>
              </fieldset>
              <div className="flex flex-wrap items-end gap-1.5">
                <div>
                  <MetaLabel as="label" htmlFor="convert-method" className="block text-ink-soft">Paid via</MetaLabel>
                  <select id="convert-method" name="paymentMethod" className={`${sel} mt-1`}>
                    {METHODS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                  </select>
                </div>
                <div className="min-w-0 flex-1 basis-40">
                  <MetaLabel as="label" htmlFor="convert-ref" className="block text-ink-soft">Payment reference</MetaLabel>
                  <input id="convert-ref" name="paymentReference" placeholder="UTR / transaction id"
                    className={`${inputCls} mt-1 w-full py-1.5 text-[13px]`} />
                </div>
                <div>
                  <MetaLabel as="label" htmlFor="convert-date" className="block text-ink-soft">Paid on</MetaLabel>
                  <input id="convert-date" name="paidAt" type="date"
                    className={`${inputCls} mt-1 w-40 py-1.5 text-[13px]`} />
                </div>
              </div>
              <p className="text-xs text-ink-soft">
                The client account is created with a password nobody on the team knows;
                the client claims it from a single-use link emailed to {lead!.email}.
                An existing client account with this email is linked instead.
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <StepUpField id="stepup-convert" />
                <button className={btnCls}>Convert to client</button>
              </div>
            </form>
          ) : (
            <p className="mt-2 text-[13px] text-ink-soft">
              Conversion creates a client account, so only the Owner or an Admin can run it.
              Keep working this lead here and ask them to convert from this page when the deal closes.
            </p>
          )}
        </section>
      </div>

      <div className="mt-2 grid min-w-0 gap-2 lg:grid-cols-2">
        <section className="panel min-w-0 p-2.5" aria-label="Enquiry">
          <h2 className={h2}>Enquiry</h2>
          <dl className="mt-2 space-y-1 text-[13px]">
            <div className="flex flex-wrap gap-x-2"><dt className="font-semibold text-ink-soft">Interest</dt><dd>{lead!.interest || "General"}</dd></div>
            {lead!.business && <div className="flex flex-wrap gap-x-2"><dt className="font-semibold text-ink-soft">Business</dt><dd>{lead!.business}</dd></div>}
            <div className="flex flex-wrap gap-x-2"><dt className="font-semibold text-ink-soft">Source</dt><dd>{lead!.source}</dd></div>
          </dl>
          <p className="mt-2 whitespace-pre-wrap text-[13px] text-ink-soft">
            {lead!.message || "No message with this enquiry."}
          </p>
          {lead!.notes && (
            <p className="mt-2 border-t border-line pt-2 text-[13px]">
              <span className="font-semibold text-ink-soft">Team notes: </span>{lead!.notes}
            </p>
          )}
        </section>

        <section className="panel min-w-0 p-2.5" aria-label="Timeline">
          <h2 className={h2}>Timeline</h2>
          <ol className="mt-2 space-y-1 border-l border-line pl-3 text-[13px] text-ink-soft">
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
        <section className="panel mt-2 min-w-0 p-2.5" aria-label="Orders from this lead">
          <h2 className={h2}>Orders from this lead</h2>
          <Table className="mt-1.5 text-[13px] leading-snug [&_td]:py-1 [&_th]:py-1">
            <thead><tr><Th>Item</Th><Th className="text-right">Amount</Th><Th>Status</Th><Th>Invoice</Th><Th>Payment</Th><Th>Actions</Th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="transition-colors hover:bg-surface-2">
                  <Td>{o.itemName} · {o.billing === "ONE_TIME" ? "One-time" : o.billing.toLowerCase()}
                    <span className="block text-xs text-ink-faint">
                      {fmtDate(o.createdAt)}{o.createdBy ? ` · created by ${o.createdBy}` : ""}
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
                          className="inline-flex min-h-10 items-center font-semibold text-accent-deep hover:underline">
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

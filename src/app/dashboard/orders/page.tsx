import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { label, ORDER_LABEL, INVOICE_LABEL, fmtDate, isActive, inGrace } from "@/lib/status";
import { Badge, EmptyState, Notice, Table, Th, Td, buttonVariants } from "@/components/ui";
import { resumePendingOrderAction, cancelPendingOrderAction, cancelSubscriptionAction, resumeSubscriptionAction } from "@/lib/pdf-actions";
import { renewalWarning } from "@/lib/workflow";
export const metadata = { title: "Orders & invoices — AgentLuice" };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const orders = await db.order.findMany({
    where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { invoice: true },
  });
  // Active plans live in billing too, so Cancel/Resume is reachable here
  // (the refund policy points clients to this page), not only on the
  // service page. Same actions as the service page — no second logic.
  const subscriptions = await db.subscription.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    select: {
      id: true, status: true, billing: true, cancelAtPeriodEnd: true,
      currentPeriodEnd: true, graceUntil: true,
      plan: { select: { name: true, slug: true, monthlyPaise: true, yearlyPaise: true } },
      order: { select: { testMode: true } },
    },
  });
  const activePlans = subscriptions.filter((s) => isActive(s));
  // Test payments are not money paid — exclude from the total, say so.
  const paidTotal = orders.filter((o) => o.status === "PAID" && !o.testMode).reduce((sum, o) => sum + o.amountPaise, 0);
  const testPaidCount = orders.filter((o) => o.status === "PAID" && o.testMode).length;
  const pendingCount = orders.filter((o) => o.status === "PENDING_PAYMENT").length;
  const paidCount = orders.filter((o) => o.status === "PAID").length;
  const otherCount = orders.length - paidCount - pendingCount;
  return (
    <div className="rise">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
        <div>
          <h1 className="display-md">Orders &amp; invoices</h1>
          <p className="mt-1 text-note text-ink-soft">All your orders and invoices.</p>
        </div>
        <a href="/dashboard/orders/export" className={buttonVariants({ variant: "outline", size: "sm" })}>Download CSV</a>
      </div>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-4"><Notice>{sp.notice}</Notice></div>}
      {orders.length > 0 && (
        <>
        <dl className="panel mt-4 grid grid-cols-3 divide-x divide-line overflow-hidden">
          {[
            ["Orders", String(orders.length)],
            ["Paid in total", rupees(paidTotal), ""],
            ["Pending payment", String(pendingCount)],
          ].map(([dt, dd, note]) => (
            <div key={dt} className="px-4 py-3.5">
              <dt className="text-xs font-medium text-ink-soft">{dt}</dt>
              <dd className="mt-1 text-2xl leading-none font-semibold tracking-tight tabular-nums">{dd}</dd>
              {note ? <dd className="mt-1 text-micro font-medium text-warn">{note}</dd> : null}
            </div>
          ))}
        </dl>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium text-ink-soft tabular-nums">
          <span aria-hidden className="flex h-2.5 min-w-40 flex-1 overflow-hidden rounded-full bg-paper-deep">
            <span className="h-full bg-success" style={{ width: `${Math.round((paidCount / orders.length) * 100)}%` }} />
            <span className="h-full bg-warn" style={{ width: `${Math.round((pendingCount / orders.length) * 100)}%` }} />
            <span className="h-full bg-line-strong" style={{ width: `${Math.round((otherCount / orders.length) * 100)}%` }} />
          </span>
          <span><span aria-hidden className="mr-1 inline-block h-2 w-2 rounded-full bg-success" />{paidCount} paid</span>
          <span><span aria-hidden className="mr-1 inline-block h-2 w-2 rounded-full bg-warn" />{pendingCount} pending</span>
          {otherCount > 0 && <span><span aria-hidden className="mr-1 inline-block h-2 w-2 rounded-full bg-line-strong" />{otherCount} other</span>}
        </div>
        </>
      )}
      {activePlans.length > 0 && (
        <section className="panel mt-4 overflow-hidden" aria-label="Your plans">
          <h2 className="border-b border-line px-4 py-3 text-body font-semibold tracking-tight">Your plans</h2>
          <ul className="divide-y divide-line px-4">
            {activePlans.map((s) => {
              const grace = inGrace(s);
              const warning = renewalWarning(s);
              return (
                <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3.5">
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      <Link href={`/dashboard/service/${s.plan.slug}`} className="hover:underline">{s.plan.name}</Link>
                      {s.cancelAtPeriodEnd
                        ? <Badge tone="pending">Cancels on {fmtDate(s.currentPeriodEnd)}</Badge>
                        : grace || warning
                          ? <Badge tone="pending">Active · renew soon{warning && !grace ? ` · ${warning.daysLeft}d left` : ""}</Badge>
                          : <Badge tone="active">Active</Badge>}
                      
                    </p>
                    <p className="mt-0.5 text-note text-ink-soft tabular-nums">
                      {s.billing === "YEARLY" ? "Yearly" : "Monthly"} ·{" "}
                      {s.cancelAtPeriodEnd
                        ? `service stays active until ${fmtDate(s.currentPeriodEnd)}, then stops — it will not renew`
                        : grace && s.graceUntil
                          ? `period ended ${fmtDate(s.currentPeriodEnd)} · stays on until ${fmtDate(s.graceUntil)} — renew before then`
                          : `current period ends ${fmtDate(s.currentPeriodEnd)} — renew before then to continue`}
                    </p>
                  </div>
                  {warning && (
                    <Link href={`/checkout?plan=${s.plan.slug}&billing=${s.billing}`}
                      className={buttonVariants({ size: "sm" })}>
                      Renew in one tap · {rupees(s.billing === "YEARLY" ? s.plan.yearlyPaise : s.plan.monthlyPaise)}/{s.billing === "YEARLY" ? "year" : "month"}
                    </Link>
                  )}
                  {s.cancelAtPeriodEnd ? (
                    <form action={resumeSubscriptionAction}>
                      <input type="hidden" name="plan" value={s.plan.slug} />
                      <button className={buttonVariants({ variant: "outline", size: "sm" })}>Resume plan</button>
                    </form>
                  ) : (
                    <details className="group">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-full px-3 text-sm font-medium text-ink-soft hover:text-danger [&::-webkit-details-marker]:hidden">Cancel plan <span aria-hidden className="ml-1 text-ink-faint">▾</span></summary>
                      <form action={cancelSubscriptionAction} className="mt-2 max-w-sm rounded-xl border border-danger/30 bg-danger-soft/40 p-3">
                        <input type="hidden" name="plan" value={s.plan.slug} />
                        <p className="mb-2 text-xs leading-relaxed text-ink-soft">
                          Cancel {s.plan.name}?{" "}
                          {grace
                            ? "Cancelling stops renewal and ends the grace period — the service stops now. Refunds follow the refund policy."
                            : `Cancelling stops renewal; service stays active until ${fmtDate(s.currentPeriodEnd)}. Refunds follow the refund policy.`}
                        </p>
                        <button className={buttonVariants({ variant: "outline", size: "sm" })}>Confirm cancellation</button>
                      </form>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="border-t border-line px-4 py-2.5 text-xs text-ink-soft">Nothing is charged automatically — renewal happens only when you pay again.</p>
        </section>
      )}
      <section className="panel mt-4 overflow-hidden">
        {orders.length ? (
          <div className="px-4 py-1.5 [&_td]:py-2.5 [&_th]:py-2">
            <Table>
              <thead><tr><Th>Item</Th><Th>Billing</Th><Th className="text-right">Amount</Th><Th>Status</Th><Th>Invoice</Th>{pendingCount > 0 && <Th>Action</Th>}<Th className="text-right">Date</Th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-surface-2">
                    <Td className="font-medium">{o.itemName}</Td>
                    <Td className="text-ink-soft">{o.billing === "ONE_TIME" ? "One-time" : o.billing === "YEARLY" ? "Yearly" : "Monthly"}</Td>
                    <Td className="text-right font-semibold tabular-nums">{rupees(o.amountPaise)}
                    </Td>
                    <Td><Badge tone={o.status === "PAID" ? "active" : o.status === "PENDING_PAYMENT" ? "pending" : "expired"}>{label(ORDER_LABEL, o.status)}</Badge></Td>
                    <Td>
                      {o.invoice ? (
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs">{o.invoice.number}</span>
                          <span className="text-ink-soft">{label(INVOICE_LABEL, o.invoice.status)}</span>
                          <a href={`/dashboard/orders/invoice/${o.invoice.id}`} className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">Download PDF</a>
                          <a href={`https://wa.me/?text=${encodeURIComponent(`AgentLuice invoice ${o.invoice.number} — ${o.itemName}, ${rupees(o.amountPaise)} (${fmtDate(o.createdAt)}). The PDF is in my AgentLuice dashboard under Orders & invoices.`)}`}
                            target="_blank" rel="noopener noreferrer"
                            className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">Share on WhatsApp</a>
                        </span>
                      ) : <span className="text-ink-faint">—</span>}
                    </Td>
                    {pendingCount > 0 && <Td>
                      {o.status === "PENDING_PAYMENT" ? (
                        <span className="flex flex-wrap gap-1.5">
                          <form action={resumePendingOrderAction}>
                            <input type="hidden" name="orderId" value={o.id} />
                            <button className={buttonVariants({ size: "sm" })}>Pay now</button>
                          </form>
                          <form action={cancelPendingOrderAction}>
                            <input type="hidden" name="orderId" value={o.id} />
                            <button className={buttonVariants({ variant: "ghost", size: "sm" })}>Cancel order</button>
                          </form>
                        </span>
                      ) : <span className="text-ink-faint">—</span>}
                    </Td>}
                    <Td className="text-right whitespace-nowrap text-ink-soft tabular-nums">{fmtDate(o.createdAt)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        ) : (
          <div className="p-4 sm:p-6">
            <EmptyState title="No orders yet."
              action={<Link href="/plans" className={buttonVariants({ size: "sm" })}>See plans</Link>}>
              When you buy a plan, the order and its invoice will appear here.
            </EmptyState>
          </div>
        )}
      </section>
    </div>
  );
}

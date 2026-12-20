import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { label, ORDER_LABEL, INVOICE_LABEL, fmtDate } from "@/lib/status";
import { Badge, EmptyState, Notice, Table, Th, Td, buttonVariants } from "@/components/ui";
import { resumePendingOrderAction, cancelPendingOrderAction } from "@/lib/pdf-actions";
export const metadata = { title: "Orders & invoices — AgentLuice" };
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const orders = await db.order.findMany({
    where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { invoice: true },
  });
  // Test payments are not money paid — exclude from the total, say so.
  const paidTotal = orders.filter((o) => o.status === "PAID" && !o.testMode).reduce((sum, o) => sum + o.amountPaise, 0);
  const testPaidCount = orders.filter((o) => o.status === "PAID" && o.testMode).length;
  const pendingCount = orders.filter((o) => o.status === "PENDING_PAYMENT").length;
  return (
    <div className="rise">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
        <div>
          <h1 className="display-md">Orders &amp; invoices</h1>
          <p className="mt-1 text-[13px] text-ink-soft">Every order and invoice for your account.</p>
        </div>
        <a href="/dashboard/orders/export" className={buttonVariants({ variant: "outline", size: "sm" })}>Download CSV</a>
      </div>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-4"><Notice>{sp.notice}</Notice></div>}
      {orders.length > 0 && (
        <dl className="panel mt-4 grid grid-cols-3 divide-x divide-line overflow-hidden">
          {[
            ["Orders", String(orders.length)],
            ["Paid in total", rupees(paidTotal), testPaidCount > 0 ? `${testPaidCount} test payment${testPaidCount === 1 ? "" : "s"} excluded` : ""],
            ["Pending payment", String(pendingCount)],
          ].map(([dt, dd, note]) => (
            <div key={dt} className="px-4 py-3.5">
              <dt className="text-xs font-medium text-ink-soft">{dt}</dt>
              <dd className="mt-1 text-2xl leading-none font-semibold tracking-tight tabular-nums">{dd}</dd>
              {note ? <dd className="mt-1 text-[11px] font-medium text-marigold">{note}</dd> : null}
            </div>
          ))}
        </dl>
      )}
      <section className="panel mt-4 overflow-hidden">
        {orders.length ? (
          <div className="px-4 py-1.5 [&_td]:py-2.5 [&_th]:py-2">
            <Table>
              <thead><tr><Th>Item</Th><Th>Billing</Th><Th className="text-right">Amount</Th><Th>Status</Th><Th>Invoice</Th>{pendingCount > 0 && <Th>Action</Th>}<Th className="text-right">Date</Th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-surface-2">
                    <Td className="font-medium">{o.itemName}{o.testMode && <span className="block text-xs font-medium text-marigold">test payment — no money taken</span>}</Td>
                    <Td className="text-ink-soft">{o.billing === "ONE_TIME" ? "One-time" : o.billing === "YEARLY" ? "Yearly" : "Monthly"}</Td>
                    <Td className="text-right font-semibold tabular-nums">{rupees(o.amountPaise)}
                    </Td>
                    <Td><Badge tone={o.status === "PAID" ? "active" : o.status === "PENDING_PAYMENT" ? "pending" : "expired"}>{label(ORDER_LABEL, o.status)}</Badge></Td>
                    <Td>
                      {o.invoice ? (
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs">{o.invoice.number}</span>
                          <span className="text-ink-soft">{o.testMode ? "Test invoice" : label(INVOICE_LABEL, o.invoice.status)}</span>
                          <a href={`/dashboard/orders/invoice/${o.invoice.id}`} className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">Download PDF</a>
                          <a href={`https://wa.me/?text=${encodeURIComponent(`AgentLuice invoice ${o.invoice.number} — ${o.itemName}, ${rupees(o.amountPaise)} (${fmtDate(o.createdAt)})${o.testMode ? " (test payment — no money taken)" : ""}. The PDF is in my AgentLuice dashboard under Orders & invoices.`)}`}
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

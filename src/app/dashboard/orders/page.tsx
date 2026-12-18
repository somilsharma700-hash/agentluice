import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { label, ORDER_LABEL, INVOICE_LABEL, fmtDate } from "@/lib/status";
import { Badge, Card, Notice, Table, Th, Td, buttonVariants } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const orders = await db.order.findMany({
    where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { invoice: true },
  });
  return (
    <div>
      <h1 className="font-display text-3xl font-medium tracking-tight">Orders & invoices</h1>
      <p className="mt-1.5 text-ink-soft">
        Every order and invoice for your account.{" "}
        <a href="/dashboard/orders/export" className="font-semibold text-accent-deep underline">Download CSV</a>
      </p>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.notice && <Notice>{sp.notice}</Notice>}
      </div>
      <Card className="mt-6 p-5">
        {orders.length ? (
          <Table>
            <thead><tr><Th>Item</Th><Th>Billing</Th><Th>Amount</Th><Th>Status</Th><Th>Invoice</Th><Th>Date</Th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <Td className="font-medium">{o.itemName}</Td>
                  <Td>{o.billing === "ONE_TIME" ? "One-time" : o.billing === "YEARLY" ? "Yearly" : "Monthly"}</Td>
                  <Td>{rupees(o.amountPaise)}</Td>
                  <Td><Badge tone={o.status === "PAID" ? "verified" : o.status === "PENDING_PAYMENT" ? "inferred" : "unknown"}>{label(ORDER_LABEL, o.status)}</Badge></Td>
                  <Td>
                    {o.invoice ? (
                      <span className="flex flex-wrap items-center gap-2">
                        <span>{o.invoice.number} · {label(INVOICE_LABEL, o.invoice.status)}</span>
                        <a href={`/dashboard/orders/invoice/${o.invoice.id}`} className="font-semibold text-accent-deep underline">Download PDF</a>
                      </span>
                    ) : "—"}
                  </Td>
                  <Td>{fmtDate(o.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <div>
            <p className="text-sm text-ink-soft">No orders yet.</p>
            <Link href="/plans" className={`${buttonVariants({ size: "sm" })} mt-3`}>See plans</Link>
          </div>
        )}
      </Card>
    </div>
  );
}

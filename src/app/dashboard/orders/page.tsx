
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { Badge, Card, Table, Th, Td } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Page(){
  const user = await requireUser();
  const orders = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { invoice: true } });
  return (<div><h1 className="font-display text-3xl font-medium tracking-tight">Orders & invoices</h1>
    <p className="mt-1.5 text-ink-soft">Every order you place reaches our team dashboard. Invoices appear here. <a href="/dashboard/orders/export" className="font-semibold text-accent-deep underline">Download CSV (your data export)</a></p>
    <Card className="mt-6 p-5">{orders.length ? (
      <Table><thead><tr><Th>Item</Th><Th>Billing</Th><Th>Amount</Th><Th>Status</Th><Th>Invoice</Th><Th>Date</Th></tr></thead>
      <tbody>{orders.map(o=>(<tr key={o.id}><Td className="font-medium">{o.itemName}</Td><Td>{o.billing.replaceAll("_"," ")}</Td><Td>{rupees(o.amountPaise)}</Td><Td><Badge tone="inferred">{o.testMode ? "Paid · test mode" : o.status}</Badge></Td><Td>{o.invoice ? `${o.invoice.number} · ${o.invoice.status.replaceAll("_"," ")}` : "—"}</Td><Td>{o.createdAt.toLocaleDateString("en-IN")}</Td></tr>))}</tbody></Table>
    ) : <p className="text-sm text-ink-soft">No orders yet.</p>}</Card></div>);
}


import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { adminLeadStatusAction, adminTaskStatusAction, adminInvoiceAction } from "@/lib/pdf-actions";
import { Badge, Card, Notice, Table, Th, Td, inputCls, btnGhost } from "@/components/ui";
export const dynamic = "force-dynamic";
const sel = "rounded-md border border-line-strong bg-surface px-2 py-1.5 text-sm";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string,string>> }){
  await requireAdmin(); const sp = await searchParams;
  const [leads, orders, clients, tasks] = await Promise.all([
    db.lead.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { invoice: true, user: { select: { name: true, email: true } } } }),
    db.user.findMany({ where: { role: "CLIENT" }, orderBy: { createdAt: "desc" }, take: 50, include: { subscriptions: { include: { plan: { select: { name: true } } } }, _count: { select: { orders: true, sites: true } } } }),
    db.serviceTask.findMany({ orderBy: { updatedAt: "desc" }, take: 50, include: { user: { select: { name: true, email: true } } } }),
  ]);
  return (<div>
    <h1 className="mt-6 font-display text-3xl font-medium tracking-tight">CRM — leads, orders, invoices</h1>
    <p className="mt-1.5 text-ink-soft">Every inquiry and order from the website lands here. The team delivers services and raises invoices from this platform.</p>
    <div className="mt-4 space-y-3">{sp.error && <Notice tone="err">{sp.error}</Notice>}{sp.notice && <Notice>{sp.notice}</Notice>}</div>

    <Card className="mt-6 p-5"><h2 className="font-display text-xl font-semibold">Leads & inquiries ({leads.length})</h2>
      {leads.length ? <Table className="mt-3"><thead><tr><Th>Lead</Th><Th>Interest</Th><Th>Message</Th><Th>Status / assign</Th></tr></thead><tbody>
        {leads.map(l=>(<tr key={l.id}><Td><span className="font-medium">{l.name}</span><br/><span className="text-ink-soft">{l.business} · {l.email} {l.phone}</span></Td><Td>{l.interest}</Td><Td className="max-w-xs">{l.message}</Td>
        <Td><form action={adminLeadStatusAction} className="flex flex-wrap items-center gap-2"><input type="hidden" name="id" value={l.id} />
          <select name="status" defaultValue={l.status} className={sel}><option>NEW</option><option>CONTACTED</option><option>CONVERTED</option><option>LOST</option></select>
          <input name="assignee" defaultValue={l.assignee} placeholder="Assignee" className={`${inputCls} w-28 py-1.5`} />
          <input name="notes" defaultValue={l.notes} placeholder="Notes" className={`${inputCls} w-36 py-1.5`} />
          <button className={btnGhost}>Save</button></form></Td></tr>))}
      </tbody></Table> : <p className="mt-2 text-sm text-ink-soft">No leads yet.</p>}
    </Card>

    <Card className="mt-4 p-5"><h2 className="font-display text-xl font-semibold">Orders & invoices ({orders.length})</h2>
      {orders.length ? <Table className="mt-3"><thead><tr><Th>Client</Th><Th>Item</Th><Th>Amount</Th><Th>Status</Th><Th>Invoice</Th></tr></thead><tbody>
        {orders.map(o=>(<tr key={o.id}><Td><span className="font-medium">{o.user.name}</span><br/><span className="text-ink-soft">{o.user.email}</span></Td><Td>{o.itemName} · {o.billing.replaceAll("_"," ")}</Td><Td>{rupees(o.amountPaise)}</Td>
        <Td><Badge tone="inferred">{o.testMode ? "Paid · test mode" : o.status}</Badge></Td>
        <Td>{o.invoice ? <form action={adminInvoiceAction} className="flex items-center gap-2"><input type="hidden" name="orderId" value={o.id} /><span className="font-mono text-xs">{o.invoice.number}</span>
          <select name="status" defaultValue={o.invoice.status} className={sel}><option>ISSUED_TEST</option><option>PAID_TEST</option><option>VOID</option></select><button className={btnGhost}>Save</button></form>
          : <form action={adminInvoiceAction}><input type="hidden" name="orderId" value={o.id} /><button className={btnGhost}>Raise invoice</button></form>}</Td></tr>))}
      </tbody></Table> : <p className="mt-2 text-sm text-ink-soft">No orders yet.</p>}
    </Card>

    <Card className="mt-4 p-5"><h2 className="font-display text-xl font-semibold">Service delivery queue ({tasks.length})</h2>
      {tasks.length ? <Table className="mt-3"><thead><tr><Th>Client</Th><Th>Service</Th><Th>Status / assign / client note</Th></tr></thead><tbody>
        {tasks.map(t=>(<tr key={t.id}><Td><span className="font-medium">{t.user.name}</span><br/><span className="text-ink-soft">{t.user.email}</span></Td><Td>{t.service}</Td>
        <Td><form action={adminTaskStatusAction} className="flex flex-wrap items-center gap-2"><input type="hidden" name="id" value={t.id} />
          <select name="status" defaultValue={t.status} className={sel}><option>SETUP</option><option>IN_PROGRESS</option><option>WAITING_CLIENT</option><option>LIVE</option></select>
          <input name="assignee" defaultValue={t.assignee} placeholder="Assignee" className={`${inputCls} w-28 py-1.5`} /><select name="deliveryMode" defaultValue={t.deliveryMode} className={sel} aria-label="Who delivers this service"><option value="TEAM">Our team delivers</option><option value="OWNER">Owner delivers</option><option value="PARTNER">Partner delivers</option><option value="SELF_SERVE">Client self-serve</option></select>
          <input name="note" defaultValue={t.note} className={`${inputCls} w-64 py-1.5`} />
          <button className={btnGhost}>Save</button></form></Td></tr>))}
      </tbody></Table> : <p className="mt-2 text-sm text-ink-soft">No service tasks yet.</p>}
    </Card>

    <Card className="mt-4 p-5"><h2 className="font-display text-xl font-semibold">Clients ({clients.length})</h2>
      {clients.length ? <Table className="mt-3"><thead><tr><Th>Client</Th><Th>Active services</Th><Th>Orders</Th><Th>Websites</Th><Th>Joined</Th></tr></thead><tbody>
        {clients.map(c=>(<tr key={c.id}><Td><span className="font-medium">{c.name}</span><br/><span className="text-ink-soft">{c.email}</span></Td>
        <Td>{c.subscriptions.filter(s=>s.status==="ACTIVE").map(s=>s.plan.name).join(", ") || "—"}</Td><Td>{c._count.orders}</Td><Td>{c._count.sites}</Td><Td>{c.createdAt.toLocaleDateString("en-IN")}</Td></tr>))}
      </tbody></Table> : <p className="mt-2 text-sm text-ink-soft">No clients yet.</p>}
    </Card>
  </div>);
}

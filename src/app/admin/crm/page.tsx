import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import {
  adminLeadStatusAction, adminTaskStatusAction, adminInvoiceAction,
  adminOrderAction, adminDomainAction, adminDeliverableAction,
} from "@/lib/pdf-actions";
import {
  isActive, label, ORDER_LABEL, INVOICE_LABEL, DOMAIN_LABEL, TASK_LABEL, DELIVERABLE_LABEL, fmtDate,
} from "@/lib/status";
import { Badge, Card, Notice, Table, Th, Td, inputCls, btnGhost } from "@/components/ui";
import { AdminSearch } from "@/components/admin-controls";
export const dynamic = "force-dynamic";
const sel = "rounded-md border border-line-strong bg-surface px-2 py-1.5 text-sm";
const PAGE = 20;
const pageOf = (v?: string) => Math.max(1, Math.min(500, Number(v) || 1));

function Pager({ param, page, total, q }: { param: string; page: number; total: number; q: string }) {
  const pages = Math.max(1, Math.ceil(total / PAGE));
  if (pages <= 1) return <p className="mt-3 text-xs text-ink-soft">{total} total</p>;
  const href = (p: number) => `/admin/crm?${new URLSearchParams({ ...(q ? { q } : {}), [param]: String(p) })}`;
  return (
    <nav aria-label="Pagination" className="mt-3 flex items-center gap-2 text-sm">
      {page > 1 && <Link href={href(page - 1)} className={btnGhost}>Previous</Link>}
      <span className="font-mono text-xs text-ink-soft">Page {page} of {pages} · {total} total</span>
      {page < pages && <Link href={href(page + 1)} className={btnGhost}>Next</Link>}
    </nav>
  );
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 120);
  const lp = pageOf(sp.lp), op = pageOf(sp.op), tp = pageOf(sp.tp), cp = pageOf(sp.cp), dp = pageOf(sp.dp);
  const leadWhere = q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }, { business: { contains: q } }, { phone: { contains: q } }] } : {};
  const orderWhere = q ? { OR: [{ itemName: { contains: q } }, { user: { email: { contains: q } } }, { user: { name: { contains: q } } }] } : {};
  const clientWhere = { role: "CLIENT", ...(q ? { OR: [{ name: { contains: q } }, { email: { contains: q } }] } : {}) };
  const domainWhere = q ? { host: { contains: q } } : {};
  const [
    leads, leadTotal, orders, orderTotal, clients, clientTotal,
    tasks, taskTotal, domains, domainTotal, deliverables, allClients,
  ] = await Promise.all([
    db.lead.findMany({ where: leadWhere, orderBy: { createdAt: "desc" }, skip: (lp - 1) * PAGE, take: PAGE }),
    db.lead.count({ where: leadWhere }),
    db.order.findMany({ where: orderWhere, orderBy: { createdAt: "desc" }, skip: (op - 1) * PAGE, take: PAGE, include: { invoice: true, user: { select: { name: true, email: true, phone: true } } } }),
    db.order.count({ where: orderWhere }),
    db.user.findMany({
      where: clientWhere, orderBy: { createdAt: "desc" }, skip: (cp - 1) * PAGE, take: PAGE,
      select: {
        id: true, name: true, email: true, phone: true, createdAt: true, disabled: true,
        subscriptions: { select: { status: true, currentPeriodEnd: true, plan: { select: { name: true } } } },
        _count: { select: { orders: true, sites: true } },
      },
    }),
    db.user.count({ where: clientWhere }),
    db.serviceTask.findMany({ orderBy: { updatedAt: "desc" }, skip: (tp - 1) * PAGE, take: PAGE, include: { user: { select: { name: true, email: true } } } }),
    db.serviceTask.count(),
    db.domain.findMany({ where: domainWhere, orderBy: { createdAt: "desc" }, skip: (dp - 1) * PAGE, take: PAGE, include: { user: { select: { name: true, email: true } } } }),
    db.domain.count({ where: domainWhere }),
    db.serviceDeliverable.findMany({ orderBy: { createdAt: "desc" }, take: 20, include: { user: { select: { name: true, email: true } } } }),
    db.user.findMany({ where: { role: "CLIENT" }, orderBy: { name: "asc" }, take: 200, select: { id: true, name: true, email: true } }),
  ]);
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-medium tracking-tight">CRM — leads, orders, delivery</h1>
      <p className="mt-1.5 max-w-2xl text-ink-soft">
        Every inquiry and order from the website lands here. Confirm payments, deliver services,
        manage domains and send deliverables for client approval from this screen.
      </p>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.notice && <Notice>{sp.notice}</Notice>}
      </div>
      <div className="mt-5">
        <AdminSearch action="/admin/crm" q={q} placeholder="Name, email, business, domain…" />
      </div>

      <Card className="mt-6 p-5">
        <h2 className="font-display text-xl font-semibold">Leads & inquiries ({leadTotal})</h2>
        {leads.length ? (
          <Table className="mt-3">
            <thead><tr><Th>Lead</Th><Th>Interest</Th><Th>Message</Th><Th>Status / assign</Th></tr></thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id}>
                  <Td>
                    <span className="font-medium">{l.name}</span><br />
                    <span className="text-ink-soft">{l.business} · <a className="underline" href={`mailto:${l.email}`}>{l.email}</a>
                      {l.phone && <> · <a className="underline" href={`tel:${l.phone}`}>{l.phone}</a>
                      {" "}<a className="underline" href={`https://wa.me/${l.phone.replace(/[^0-9]/g, "")}`}>WhatsApp</a></>}
                    </span><br />
                    <span className="text-xs text-ink-soft">{fmtDate(l.createdAt)}{l.userId ? " · has account" : ""}</span>
                  </Td>
                  <Td>{l.interest}</Td>
                  <Td className="max-w-xs">{l.message}</Td>
                  <Td>
                    <form action={adminLeadStatusAction} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={l.id} />
                      <select name="status" defaultValue={l.status} className={sel} aria-label="Lead status">
                        <option value="NEW">New</option><option value="CONTACTED">Contacted</option>
                        <option value="CONVERTED">Converted</option><option value="LOST">Lost</option>
                      </select>
                      <input name="assignee" defaultValue={l.assignee} placeholder="Assignee" className={`${inputCls} w-28 py-1.5`} />
                      <input name="notes" defaultValue={l.notes} placeholder="Notes" className={`${inputCls} w-36 py-1.5`} />
                      <button className={btnGhost}>Save</button>
                    </form>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <p className="mt-2 text-sm text-ink-soft">No leads{q ? " match that search" : " yet"}.</p>}
        <Pager param="lp" page={lp} total={leadTotal} q={q} />
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="font-display text-xl font-semibold">Orders & invoices ({orderTotal})</h2>
        {orders.length ? (
          <Table className="mt-3">
            <thead><tr><Th>Client</Th><Th>Item</Th><Th>Amount</Th><Th>Status</Th><Th>Invoice</Th><Th>Actions</Th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <Td><span className="font-medium">{o.user.name}</span><br /><span className="text-ink-soft">{o.user.email}</span><br /><span className="text-xs text-ink-soft">{fmtDate(o.createdAt)}</span></Td>
                  <Td>{o.itemName} · {o.billing === "ONE_TIME" ? "One-time" : o.billing.toLowerCase()}</Td>
                  <Td>{rupees(o.amountPaise)}</Td>
                  <Td><Badge tone={o.status === "PAID" ? "verified" : o.status === "PENDING_PAYMENT" ? "inferred" : "unknown"}>{label(ORDER_LABEL, o.status)}</Badge></Td>
                  <Td>
                    {o.invoice ? (
                      <form action={adminInvoiceAction} className="flex items-center gap-2">
                        <input type="hidden" name="orderId" value={o.id} />
                        <span className="font-mono text-xs">{o.invoice.number}</span>
                        <select name="status" defaultValue={o.invoice.status} className={sel} aria-label="Invoice status">
                          <option value="ISSUED">Issued</option><option value="PAID">Paid</option><option value="VOID">Void</option>
                        </select>
                        <button className={btnGhost}>Save</button>
                      </form>
                    ) : (
                      <form action={adminInvoiceAction}><input type="hidden" name="orderId" value={o.id} /><button className={btnGhost}>Raise invoice</button></form>
                    )}
                  </Td>
                  <Td>
                    <div className="flex flex-wrap gap-1.5">
                      {o.status === "PENDING_PAYMENT" && (
                        <form action={adminOrderAction}>
                          <input type="hidden" name="orderId" value={o.id} />
                          <button name="action" value="MARK_PAID" className={btnGhost}>Mark paid & activate</button>
                        </form>
                      )}
                      {o.status !== "CANCELLED" && o.status !== "REFUNDED" && (
                        <form action={adminOrderAction}>
                          <input type="hidden" name="orderId" value={o.id} />
                          <button name="action" value={o.status === "PAID" ? "REFUND" : "CANCEL"} className={btnGhost}>
                            {o.status === "PAID" ? "Refund" : "Cancel"}
                          </button>
                        </form>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <p className="mt-2 text-sm text-ink-soft">No orders{q ? " match that search" : " yet"}.</p>}
        <Pager param="op" page={op} total={orderTotal} q={q} />
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="font-display text-xl font-semibold">Service delivery queue ({taskTotal})</h2>
        {tasks.length ? (
          <Table className="mt-3">
            <thead><tr><Th>Client</Th><Th>Service</Th><Th>Status / assign / client note</Th></tr></thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t.id}>
                  <Td><span className="font-medium">{t.user.name}</span><br /><span className="text-ink-soft">{t.user.email}</span></Td>
                  <Td>{t.service}</Td>
                  <Td>
                    <form action={adminTaskStatusAction} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={t.id} />
                      <select name="status" defaultValue={t.status} className={sel} aria-label="Delivery status">
                        <option value="SETUP">Setting up</option><option value="IN_PROGRESS">In progress</option>
                        <option value="WAITING_CLIENT">Waiting for client</option><option value="LIVE">Live</option>
                      </select>
                      <input name="assignee" defaultValue={t.assignee} placeholder="Assignee" className={`${inputCls} w-28 py-1.5`} />
                      <select name="deliveryMode" defaultValue={t.deliveryMode} className={sel} aria-label="Who delivers this service">
                        <option value="TEAM">Our team delivers</option><option value="OWNER">Owner delivers</option>
                        <option value="PARTNER">Partner delivers</option><option value="SELF_SERVE">Client self-serve</option>
                      </select>
                      <input name="note" defaultValue={t.note} className={`${inputCls} w-64 py-1.5`} aria-label="Note the client sees" />
                      <button className={btnGhost}>Save</button>
                    </form>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <p className="mt-2 text-sm text-ink-soft">No service tasks yet.</p>}
        <Pager param="tp" page={tp} total={taskTotal} q="" />
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="font-display text-xl font-semibold">Deliverables for client approval</h2>
        <form action={adminDeliverableAction} className="mt-3 flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="del-client" className="block text-xs font-semibold text-ink-soft">Client</label>
            <select id="del-client" name="userId" className={`${sel} mt-1`} required>
              <option value="">Choose client</option>
              {allClients.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="del-service" className="block text-xs font-semibold text-ink-soft">Service</label>
            <select id="del-service" name="service" className={`${sel} mt-1`}>
              <option value="website">Website</option><option value="whatsapp">WhatsApp</option>
              <option value="social">Social Media</option><option value="ads">Ads</option><option value="geo">GEO / AI</option>
            </select>
          </div>
          <div className="min-w-56 flex-1">
            <label htmlFor="del-title" className="block text-xs font-semibold text-ink-soft">Title</label>
            <input id="del-title" name="title" required placeholder="For example: 12 social posts for January" className={`${inputCls} mt-1 py-1.5`} />
          </div>
          <div>
            <label htmlFor="del-status" className="block text-xs font-semibold text-ink-soft">Status</label>
            <select id="del-status" name="status" className={`${sel} mt-1`}>
              <option value="QUEUED">In queue</option><option value="IN_PROGRESS">In progress</option>
              <option value="WAITING_APPROVAL">Waiting for approval</option>
            </select>
          </div>
          <button className={btnGhost}>Add deliverable</button>
        </form>
        {deliverables.length > 0 && (
          <Table className="mt-4">
            <thead><tr><Th>Client</Th><Th>Deliverable</Th><Th>Status</Th></tr></thead>
            <tbody>
              {deliverables.map((d) => (
                <tr key={d.id}>
                  <Td>{d.user.name}<br /><span className="text-ink-soft">{d.user.email}</span></Td>
                  <Td>{d.title}<br /><span className="text-ink-soft">{d.service} · {fmtDate(d.createdAt)}{d.note ? ` · ${d.note}` : ""}</span></Td>
                  <Td>
                    <form action={adminDeliverableAction} className="flex items-center gap-2">
                      <input type="hidden" name="id" value={d.id} />
                      <select name="status" defaultValue={d.status} className={sel} aria-label="Deliverable status">
                        {Object.entries(DELIVERABLE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                      <button className={btnGhost}>Save</button>
                    </form>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="font-display text-xl font-semibold">Domains ({domainTotal})</h2>
        {domains.length ? (
          <Table className="mt-3">
            <thead><tr><Th>Domain</Th><Th>Client</Th><Th>Status</Th><Th>Manage</Th></tr></thead>
            <tbody>
              {domains.map((d) => (
                <tr key={d.id}>
                  <Td><span className="font-mono">{d.host}</span><br /><span className="text-ink-soft">{d.kind}{d.provider ? ` · ${d.provider}` : ""}{d.checkNote ? ` · ${d.checkNote}` : ""}</span></Td>
                  <Td>{d.user.name}<br /><span className="text-ink-soft">{d.user.email}</span></Td>
                  <Td><Badge tone={d.status === "ACTIVE" ? "verified" : "inferred"}>{label(DOMAIN_LABEL, d.status)}</Badge></Td>
                  <Td>
                    <div className="flex flex-wrap gap-1.5">
                      {d.status !== "ACTIVE" && (
                        <form action={adminDomainAction}>
                          <input type="hidden" name="id" value={d.id} />
                          <button name="action" value="ACTIVE" className={btnGhost}>Activate</button>
                        </form>
                      )}
                      {d.status === "ACTIVE" && d.kind !== "SUBDOMAIN" && (
                        <form action={adminDomainAction}>
                          <input type="hidden" name="id" value={d.id} />
                          <button name="action" value="PENDING_DNS" className={btnGhost}>Deactivate</button>
                        </form>
                      )}
                      <form action={adminDomainAction}>
                        <input type="hidden" name="id" value={d.id} />
                        <button name="action" value="DELETE" className={btnGhost}>Release</button>
                      </form>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <p className="mt-2 text-sm text-ink-soft">No domains{q ? " match that search" : " yet"}.</p>}
        <Pager param="dp" page={dp} total={domainTotal} q={q} />
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="font-display text-xl font-semibold">Clients ({clientTotal})</h2>
        {clients.length ? (
          <Table className="mt-3">
            <thead><tr><Th>Client</Th><Th>Active services</Th><Th>Orders</Th><Th>Websites</Th><Th>Joined</Th></tr></thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id}>
                  <Td>
                    <span className="font-medium">{c.name}</span>{c.disabled && <> <Badge tone="unknown">Disabled</Badge></>}<br />
                    <span className="text-ink-soft">{c.email}{c.phone ? ` · ${c.phone}` : ""}</span>
                  </Td>
                  <Td>{c.subscriptions.filter((s) => isActive(s)).map((s) => s.plan.name).join(", ") || "—"}</Td>
                  <Td>{c._count.orders}</Td><Td>{c._count.sites}</Td><Td>{fmtDate(c.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <p className="mt-2 text-sm text-ink-soft">No clients{q ? " match that search" : " yet"}.</p>}
        <Pager param="cp" page={cp} total={clientTotal} q={q} />
      </Card>
    </div>
  );
}

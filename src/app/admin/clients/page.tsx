import Link from "next/link";
import { ci } from "@/lib/search";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { isActive, fmtDate } from "@/lib/status";
import { AdminSearch, AdminPagination } from "@/components/admin-controls";
import { Badge, Notice, Table, Th, Td } from "@/components/ui";
import { realPaidTotal } from "@/lib/revenue";
import { clientHealthScore, supportWaitingSince } from "@/lib/workflow";
import { ScorePill } from "@/components/workflow-bits";
export const metadata = { title: "Clients — AgentLuice Admin" };
export const dynamic = "force-dynamic";
const PAGE = 20;

export default async function AdminClients({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const admin = await requirePermission("clients:view");
  const { can } = await import("@/lib/rbac");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 120);
  const page = Math.max(1, Math.min(500, Number(sp.page) || 1));
  const filter = ["active", "disabled", "no-plan", "expiring"].includes(sp.f) ? sp.f : "";
  const sort = ["name", "oldest"].includes(sp.sort) ? sp.sort : "newest";
  const now = new Date();
  const activeSub = {
    status: "ACTIVE",
    OR: [{ currentPeriodEnd: { gt: now } }, { cancelAtPeriodEnd: false, graceUntil: { gt: now } }],
  };
  const searchWhere = q ? { OR: [{ name: ci(q) }, { email: ci(q) }, { phone: ci(q) }] } : {};
  const where = {
    role: "CLIENT",
    ...(filter === "disabled" ? { disabled: true } : {}),
    ...(filter === "active" ? { subscriptions: { some: activeSub } } : {}),
    ...(filter === "no-plan" ? { subscriptions: { none: activeSub } } : {}),
    ...(filter === "expiring" ? { subscriptions: { some: { status: "ACTIVE", currentPeriodEnd: { gt: now, lte: new Date(now.getTime() + 7 * 86400000) } } } } : {}),
    ...searchWhere,
  };
  const [total, clients, activeCount, disabledCount, allCount, noPlanCount, expiringCount] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where, orderBy: sort === "name" ? { name: "asc" } : { createdAt: sort === "oldest" ? "asc" : "desc" }, skip: (page - 1) * PAGE, take: PAGE,
      select: {
        id: true, name: true, email: true, phone: true, disabled: true, createdAt: true, emailVerifiedAt: true,
        subscriptions: { select: { status: true, billing: true, currentPeriodEnd: true, graceUntil: true, cancelAtPeriodEnd: true, plan: { select: { name: true } } } },
        orders: { select: { status: true, testMode: true, amountPaise: true, paymentRef: true, idemKey: true } },
        serviceTasks: { select: { status: true } },
        sites: { select: { status: true } },
        tickets: { where: { status: { not: "RESOLVED" } }, select: { status: true, createdAt: true, replies: { select: { authorRole: true, createdAt: true } } } },
        _count: { select: { sites: true, tickets: true, domains: true } },
      },
    }),
    db.user.count({ where: { role: "CLIENT", subscriptions: { some: activeSub }, ...searchWhere } }),
    db.user.count({ where: { role: "CLIENT", disabled: true, ...searchWhere } }),
    db.user.count({ where: { role: "CLIENT", ...searchWhere } }),
    db.user.count({ where: { role: "CLIENT", subscriptions: { none: activeSub }, ...searchWhere } }),
    db.user.count({ where: { role: "CLIENT", subscriptions: { some: { status: "ACTIVE", currentPeriodEnd: { gt: now, lte: new Date(now.getTime() + 7 * 86400000) } } }, ...searchWhere } }),
  ]);
  // List minimisation: paid totals need invoices:view, phone needs a
  // contact reason, ticket/domain counts need their module permission.
  const canPaid = can(admin.role, "invoices:view");
  // Health blends orders + support + delivery: only shown when the
  // viewer may already see those inputs — never a leaked aggregate.
  const canHealth = canPaid && can(admin.role, "support:view") && can(admin.role, "delivery:view");
  const canDomains = can(admin.role, "domains:view");
  const canTickets = can(admin.role, "support:view");
  const scrubbed = clients.map((c) => ({
    ...c,
    phone: can(admin.role, "clients:edit") || can(admin.role, "support:edit") ? c.phone : null,
    orders: canPaid ? c.orders : [],
    _count: {
      ...c._count,
      // No permission = no column at all (below), never a fake 0.
      tickets: canTickets ? c._count.tickets : null,
      domains: canDomains ? c._count.domains : null,
    },
  }));
  const colCount = 5 + (canPaid ? 1 : 0) + (canDomains ? 1 : 0) + (canTickets ? 1 : 0);
  const rows = scrubbed;
  const chips: [string, string][] = [["", `All clients (${allCount})`], ["active", `Active plan (${activeCount})`], ["no-plan", `No active plan (${noPlanCount})`], ["expiring", `Expiring soon (${expiringCount})`], ["disabled", `Disabled (${disabledCount})`]];
  return (
    <div className="rise">
      <div className="mt-1 border-b border-line pb-2">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="display-md">Clients</h1>
          <p className="min-w-0 truncate text-note text-ink-soft">Open a client for services, orders and invoices.</p>
        </div>
      </div>
      {sp.error && <div className="mt-3"><Notice tone="err">{sp.error}</Notice></div>}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-2">
        {can(admin.role, "export:view") && <a href="/admin/export?type=clients" className="inline-flex min-h-10 items-center rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-note font-semibold hover:border-accent hover:text-accent-deep">Export CSV</a>}
        <AdminSearch action="/admin/clients" q={q} placeholder="Name, email or phone…"
          hidden={{ ...(filter ? { f: filter } : {}), ...(sort !== "newest" ? { sort } : {}) }} />
        <form method="get" action="/admin/clients" className="flex items-end gap-2">
          {q && <input type="hidden" name="q" value={q} />}
          {filter && <input type="hidden" name="f" value={filter} />}
          <label className="flex items-center gap-1.5 text-note font-medium text-ink-soft">Sort
            <select name="sort" defaultValue={sort} aria-label="Sort clients"
              className="block min-h-10 rounded-lg border border-line-strong bg-surface px-2 py-1 text-note font-medium text-ink">
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="name">Name A–Z</option>
            </select>
          </label>
          <button className="inline-flex min-h-10 items-center rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-note font-semibold">Apply</button>
        </form>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter clients">
          {chips.map(([v, l]) => (
            <Link key={v || "all"} href={`/admin/clients${v || q || sort !== "newest" ? `?${new URLSearchParams({ ...(v ? { f: v } : {}), ...(q ? { q } : {}), ...(sort !== "newest" ? { sort } : {}) })}` : ""}`}
              aria-current={filter === v ? "true" : undefined}
              className={`inline-flex min-h-10 items-center rounded-full border px-2.5 py-1 text-note font-medium ${filter === v ? "border-accent bg-accent text-white" : "border-line-strong bg-surface text-ink-soft hover:border-accent hover:text-accent-deep"}`}>
              {l}
            </Link>
          ))}
        </div>
      </div>
      <section className="panel mt-2.5 overflow-hidden px-3 py-1">
        <Table className="text-note [&_td]:py-1 [&_td]:pr-3 [&_th]:py-1 [&_th]:pr-3">
          <thead><tr>
            <Th>Client</Th><Th>Active services</Th>{canPaid && <Th className="text-right">Paid total</Th>}
            <Th className="hidden md:table-cell">Websites</Th>{canDomains && <Th className="hidden md:table-cell">Domains</Th>}{canTickets && <Th className="hidden md:table-cell">Tickets</Th>}<Th className="hidden md:table-cell">Joined</Th><Th>Profile</Th>
          </tr></thead>
          <tbody>
            {rows.map((c) => {
              const paidRows = c.orders.filter((o) => o.status === "PAID").map((o) => ({ ...o, user: { email: c.email } }));
              const health = canHealth ? clientHealthScore({
                disabled: c.disabled, subscriptions: c.subscriptions, tasks: c.serviceTasks,
                openTickets: c.tickets.length,
                unansweredTickets: c.tickets.filter((t) => supportWaitingSince(t) !== null).length,
                publishedSites: c.sites.filter((x) => x.status === "PUBLISHED").length,
                draftSites: c.sites.filter((x) => x.status !== "PUBLISHED").length,
                paidOrders: paidRows.filter((o) => !o.testMode).length,
                pendingOrders: c.orders.filter((o) => o.status === "PENDING_PAYMENT").length,
              }) : null;
              const paid = realPaidTotal(paidRows);
              const active = c.subscriptions.filter((s) => isActive(s));
              const services = active.length ? active.map((s) => s.currentPeriodEnd <= new Date() && s.graceUntil ? `${s.plan.name} (grace until ${fmtDate(s.graceUntil)}, renew soon)` : `${s.plan.name} (until ${fmtDate(s.currentPeriodEnd)}${s.cancelAtPeriodEnd ? ", cancelling" : ""})`).join(", ") : "—";
              return (
                <tr key={c.id} className="transition-colors hover:bg-surface-2">
                  <Td>
                    <Link href={`/admin/clients/${c.id}`} className="font-semibold text-accent-deep underline-offset-2 hover:underline">{c.name}</Link>
                    {c.disabled && <> <Badge tone="expired">Disabled</Badge></>}
                    {health && <> <ScorePill label="Client health" score={health} /></>}
                    <span className="block max-w-64 truncate text-xs text-ink-soft" title={`${c.email}${c.phone ? ` · ${c.phone}` : ""}`}>{c.email}{c.phone ? ` · ${c.phone}` : ""}{c.emailVerifiedAt ? " · verified" : " · not verified"}</span>
                  </Td>
                  <Td className="max-w-56"><span className="block truncate" title={services}>{services}</span></Td>
                  {canPaid && <Td className="text-right font-semibold tabular-nums">{paid ? rupees(paid) : "—"}</Td>}
                  <Td className="hidden tabular-nums md:table-cell">{c._count.sites}</Td>
                  {canDomains && <Td className="hidden tabular-nums md:table-cell">{c._count.domains ?? "—"}</Td>}
                  {canTickets && <Td className="hidden tabular-nums md:table-cell">{c._count.tickets ?? "—"}</Td>}
                  <Td className="hidden whitespace-nowrap text-ink-soft tabular-nums md:table-cell">{fmtDate(c.createdAt)}</Td>
                  <Td><Link href={`/admin/clients/${c.id}`} aria-label={`Open profile for ${c.name}`} className="inline-flex min-h-10 items-center font-semibold whitespace-nowrap text-accent-deep hover:underline">Open →</Link></Td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr><Td colSpan={colCount} className="py-6 text-center">
                <span className="block font-medium text-ink">No clients match this filter.</span>
                {(q || filter) && <Link href="/admin/clients" className="mt-1 inline-flex min-h-10 items-center font-semibold text-accent-deep hover:underline">Clear search and filter</Link>}
              </Td></tr>
            )}
          </tbody>
        </Table>
        <AdminPagination base="/admin/clients" q={q} page={page} total={total} pageSize={PAGE}
          extra={{ ...(filter ? { f: filter } : {}), ...(sort !== "newest" ? { sort } : {}) }} />
      </section>
    </div>
  );
}

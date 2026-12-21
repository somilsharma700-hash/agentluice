import Link from "next/link";
import { ci } from "@/lib/search";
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
import { Badge, Notice, Table, Th, Td, inputCls, btnGhost, Eyebrow, MetaLabel } from "@/components/ui";
import nextDynamic from "next/dynamic";
const ClientsTable = nextDynamic(() => import("@/components/admin-bits").then((m) => m.ClientsTable), { loading: () => <div aria-hidden className="skeleton mt-3 h-48 rounded-2xl" /> });
import { AdminSearch } from "@/components/admin-controls";
import { BulkLeadBar } from "./bulk-leads";
import { can } from "@/lib/rbac";
import { StepUpField } from "@/components/step-up-field";
import { ConfirmButton } from "@/components/admin-confirm";
import { adminCreateLeadAction } from "@/lib/admin-actions";
import { adminDeleteLeadAction } from "@/lib/lead-actions";
import { HashScroll } from "@/components/hash-scroll";
import {
  partitionByClass, classifyLead, classifyOrder, classifyEmail,
  classifyTask, classifyDomain, classifyDeliverable, classNote, type RecordClass,
} from "@/lib/revenue";
export const metadata = { title: "CRM — AgentLuice Admin" };
export const dynamic = "force-dynamic";
const sel = "max-w-full min-w-0 min-h-10 rounded-lg border border-line-strong bg-surface px-2 py-1 text-[13px] font-medium";
const dense = "crm-cards mt-1.5 text-[13px] leading-snug [&_td]:py-1 [&_th]:py-1";
// 25/section: only the active tab renders rows (doc 115 split), so a
// fuller page stays light and cuts pager clicks in daily CRM work.
const PAGE = 25;

/** Lead card bits (user screenshot 2026-12-20: profile looked plain/tall).
 *  Avatar initials + colour-by-meaning status pill + one-tap contact. */
const AVATAR_TONES = [
  "bg-blue-100 text-blue-700", "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700", "bg-violet-100 text-violet-700",
  "bg-rose-100 text-rose-700", "bg-cyan-100 text-cyan-700",
];
const initialsOf = (name: string) =>
  name.replace(/\(.*?\)/g, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
const avatarTone = (name: string) =>
  AVATAR_TONES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_TONES.length];
const LEAD_PILL: Record<string, string> = {
  NEW: "bg-amber-100 text-amber-800",
  CONTACTED: "bg-blue-100 text-blue-800",
  QUALIFIED: "bg-violet-100 text-violet-800",
  PROPOSAL: "bg-cyan-100 text-cyan-800",
  CONVERTED: "bg-emerald-100 text-emerald-800",
  LOST: "bg-red-100 text-red-700",
};
const pageOf = (v?: string) => Math.max(1, Math.min(500, Number(v) || 1));

function Pager({ param, page, total, params, anchor }: {
  param: string; page: number; total: number; params: Record<string, string>; anchor: string;
}) {
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const current = Math.min(page, pages);
  const from = total === 0 ? 0 : (current - 1) * PAGE + 1;
  const to = Math.min(current * PAGE, total);
  const range = `Showing ${from}–${to} of ${total} all records`;
  if (pages <= 1) return <p className="mt-2 border-t border-line pt-2 font-mono text-xs text-ink-soft tabular-nums">{range}</p>;
  const href = (p: number) => `/admin/crm?${new URLSearchParams({ ...params, [param]: String(p) })}#${anchor}`;
  return (
    <nav aria-label="Pagination" className="mt-2 flex flex-wrap items-center gap-2 border-t border-line pt-2 text-sm">
      {current > 1 && <Link href={href(current - 1)} className={btnGhost}>Previous</Link>}
      <span className="font-mono text-xs text-ink-soft tabular-nums">Page {current} of {pages} · {range}</span>
      {current < pages && <Link href={href(current + 1)} className={btnGhost}>Next</Link>}
    </nav>
  );
}

/** Status facet chips. State lives in searchParams so filters are
 *  shareable/bookmarkable and survive search + pagination. */
function FilterChips({ param, current, options, params, anchor }: {
  param: string; current: string;
  options: [string, string, number][];
  params: Record<string, string>; anchor: string;
}) {
  const href = (value: string) => {
    const next = { ...params };
    if (value) next[param] = value; else delete next[param];
    // Changing a facet resets that list to page 1.
    delete next[{ ls: "lp", os: "op", ts: "tp" }[param] ?? ""];
    const qs = new URLSearchParams(next).toString();
    return `/admin/crm${qs ? `?${qs}` : ""}#${anchor}`;
  };
  return (
    <div className="mt-1.5 flex flex-wrap gap-1" role="group" aria-label="Filter by status">
      {options.map(([value, labelText, count]) => {
        const active = current === value;
        return (
          <Link key={value || "all"} href={href(value)} aria-current={active ? "true" : undefined}
            className={`inline-flex min-h-10 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium transition-colors ${active
              ? "border-accent bg-accent text-white"
              : "border-line-strong bg-surface text-ink-soft hover:border-accent hover:text-accent-deep"}`}>
            {labelText}
            <span className={`text-[11px] font-semibold tabular-nums ${active ? "text-white/85" : "text-ink-faint"}`}>{count}</span>
          </Link>
        );
      })}
    </div>
  );
}


/** Empty list with a next action, never a dead end. */
function EmptyState({ text, actions }: { text: string; actions: [string, string][] }) {
  return (
    <div className="mt-2 rounded-xl border border-dashed border-line-strong px-3 py-3 text-center">
      <p className="text-sm text-ink-soft">{text}</p>
      <p className="mt-1.5 flex flex-wrap justify-center gap-1.5">
        {actions.map(([href, labelText]) => (
          <Link key={href + labelText} href={href} className={btnGhost}>{labelText}</Link>
        ))}
      </p>
    </div>
  );
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 120);
  let lp = pageOf(sp.lp), op = pageOf(sp.op), tp = pageOf(sp.tp), cp = pageOf(sp.cp), dp = pageOf(sp.dp), delp = pageOf(sp.delp);
  const pick = (v: string | undefined, allowed: string[]) => (v && allowed.includes(v) ? v : "");
  const ls = pick(sp.ls, ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "CONVERTED", "LOST"]);
  const os = pick(sp.os, ["PENDING_PAYMENT", "PAID", "CANCELLED", "REFUNDED"]);
  const ts = pick(sp.ts, ["SETUP", "IN_PROGRESS", "WAITING_CLIENT", "LIVE"]);
  // Section split (doc 115 CRM ~587KB): only the active tab queries rows
  // and renders; nav cards carry counts for the rest. Hash links from
  // analytics/nav (#orders etc.) are mapped to ?tab= by HashScroll.
  const tab = pick(sp.tab, ["leads", "orders", "delivery", "deliverables", "domains", "clients"])
    || (os ? "orders" : ts ? "delivery" : "leads");
  const leadSearch = q ? { OR: [{ name: ci(q) }, { email: ci(q) }, { business: ci(q) }, { phone: ci(q) }] } : {};
  // Saved views (doc 112 R14): one-tap work queues, state in the URL.
  const view = pick(sp.view, ["overdue", "unassigned", "new"]);
  const viewWhere = view === "overdue"
    ? { followUpAt: { lt: new Date() }, status: { notIn: ["CONVERTED", "LOST"] } }
    : view === "unassigned" ? { assignee: "", status: { notIn: ["CONVERTED", "LOST"] } }
    : view === "new" ? { status: "NEW" } : {};
  const leadWhere = { ...leadSearch, ...viewWhere, ...(ls ? { status: ls } : {}) };
  const orderSearch = q ? { OR: [{ itemName: ci(q) }, { user: { email: ci(q) } }, { user: { name: ci(q) } }] } : {};
  const orderWhere = { ...orderSearch, ...(os ? { status: os } : {}) };
  const taskWhere = ts ? { status: ts } : {};
  const clientWhere = { role: "CLIENT", ...(q ? { OR: [{ name: ci(q) }, { email: ci(q) }] } : {}) };
  const domainWhere = { ...(q ? { host: ci(q) } : {}), ...(sp.ds === "pending" ? { status: { in: ["PENDING_DNS", "PENDING_REGISTRATION"] } } : {}) };
  let [
    leads, leadTotal, orders, orderTotal, clients, clientTotal,
    tasks, taskTotal, domains, domainTotal, deliverables, deliverableTotal, allClients,
    leadByStatus, orderByStatus, taskByStatus, classRows,
  ] = await Promise.all([
    tab === "leads" ? db.lead.findMany({ where: leadWhere, orderBy: { createdAt: "desc" }, skip: (lp - 1) * PAGE, take: PAGE }) : Promise.resolve([]),
    db.lead.count({ where: leadWhere }),
    tab === "orders" ? db.order.findMany({ where: orderWhere, orderBy: { createdAt: "desc" }, skip: (op - 1) * PAGE, take: PAGE, include: { invoice: true, user: { select: { id: true, name: true, email: true, phone: true } } } }) : Promise.resolve([]),
    db.order.count({ where: orderWhere }),
    tab === "clients" ? db.user.findMany({
      where: clientWhere, orderBy: { createdAt: "desc" }, skip: (cp - 1) * PAGE, take: PAGE,
      select: {
        id: true, name: true, email: true, phone: true, createdAt: true, disabled: true,
        subscriptions: { select: { status: true, currentPeriodEnd: true, graceUntil: true, cancelAtPeriodEnd: true, plan: { select: { name: true } } } },
        _count: { select: { orders: true, sites: true } },
      },
    }) : Promise.resolve([]),
    db.user.count({ where: clientWhere }),
    tab === "delivery" ? db.serviceTask.findMany({ where: taskWhere, orderBy: { updatedAt: "desc" }, skip: (tp - 1) * PAGE, take: PAGE, include: { user: { select: { id: true, name: true, email: true } } } }) : Promise.resolve([]),
    db.serviceTask.count({ where: taskWhere }),
    tab === "domains" ? db.domain.findMany({ where: domainWhere, orderBy: { createdAt: "desc" }, skip: (dp - 1) * PAGE, take: PAGE, include: { user: { select: { id: true, name: true, email: true } } } }) : Promise.resolve([]),
    db.domain.count({ where: domainWhere }),
    tab === "deliverables" ? db.serviceDeliverable.findMany({ orderBy: { createdAt: "desc" }, skip: (delp - 1) * PAGE, take: PAGE, include: { user: { select: { id: true, name: true, email: true } } } }) : Promise.resolve([]),
    db.serviceDeliverable.count(),
    tab === "deliverables" ? db.user.findMany({ where: { role: "CLIENT" }, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, name: true, email: true } }) : Promise.resolve([]),
    tab === "leads" ? db.lead.groupBy({ by: ["status"], where: leadSearch, _count: { status: true } }) : Promise.resolve([]),
    tab === "orders" ? db.order.groupBy({ by: ["status"], where: orderSearch, _count: { status: true } }) : Promise.resolve([]),
    tab === "delivery" ? db.serviceTask.groupBy({ by: ["status"], _count: { status: true } }) : Promise.resolve([]),
    // Minimal classifier rows for the ACTIVE tab only (doc 152): CRM
    // lists/totals/chips/pagers are all-records (demo/test stay
    // reachable for the team) and are labelled as such, with the
    // real-only breakdown next to the active section total so they
    // never contradict Overview/Analytics headline counts.
    tab === "leads" ? db.lead.findMany({ where: leadWhere, select: { email: true, idemKey: true, name: true, business: true } }).then((rows) => partitionByClass(rows, classifyLead))
    : tab === "orders" ? db.order.findMany({ where: orderWhere, select: { testMode: true, paymentRef: true, idemKey: true, user: { select: { email: true } } } }).then((rows) => partitionByClass(rows, classifyOrder))
    : tab === "delivery" ? db.serviceTask.findMany({ where: taskWhere, select: { user: { select: { email: true } } } }).then((rows) => partitionByClass(rows, classifyTask))
    : tab === "deliverables" ? db.serviceDeliverable.findMany({ select: { title: true, user: { select: { email: true } } } }).then((rows) => partitionByClass(rows, classifyDeliverable))
    : tab === "domains" ? db.domain.findMany({ where: domainWhere, select: { host: true, user: { select: { email: true } } } }).then((rows) => partitionByClass(rows, classifyDomain))
    : db.user.findMany({ where: clientWhere, select: { email: true } }).then((rows) => partitionByClass(rows, (c) => classifyEmail(c.email))),
  ]);
  const sectionLabel = (total: number, parts: Record<RecordClass, unknown[]>) =>
    `${total} all records · ${parts.real.length} real${classNote(parts.demo.length, parts.test.length, "included")}`;
  const chipNote = (
    <p className="mt-1 truncate text-[11px] text-ink-soft" title="Chip counts are all records within the current search (demo/test included). Overview and Analytics headline counts are real only, so they can be lower.">Chips: all records in current search (demo/test included); Overview/Analytics headlines are real only.</p>
  );
  // RBAC read gate (docs/48): sections a role cannot view are scrubbed
  // server-side — no PII, counts or rows reach the HTML (direct URL safe).
  if (!can(admin.role, "leads:view")) { leads = []; leadTotal = 0; leadByStatus = []; }
  // Lead timeline (doc 112 R14): audit events whose detail is the lead id.
  const leadEvents = tab === "leads" && leads.length
    ? await db.auditLog.findMany({ where: { detail: { in: leads.map((l) => l.id) } }, orderBy: { createdAt: "asc" }, take: 200, select: { detail: true, action: true, actor: true, createdAt: true } })
    : [];
  const eventsOf = (id: string) => leadEvents.filter((e) => e.detail === id);
  if (!can(admin.role, "orders:view")) { orders = []; orderTotal = 0; orderByStatus = []; }
  if (!can(admin.role, "delivery:view")) { tasks = []; taskTotal = 0; taskByStatus = []; deliverables = []; deliverableTotal = 0; }
  if (!can(admin.role, "domains:view")) { domains = []; domainTotal = 0; }
  if (!can(admin.role, "clients:view")) { clients = []; clientTotal = 0; allClients = []; }
  const tabPerm = { leads: "leads:view", orders: "orders:view", delivery: "delivery:view", deliverables: "delivery:view", domains: "domains:view", clients: "clients:view" } as const;
  const shownClassRows = can(admin.role, tabPerm[tab as keyof typeof tabPerm])
    ? classRows : { real: [], demo: [], test: [] };
  // Invoice detail needs invoices:view (SALES/DELIVERY see orders, not
  // invoice numbers/PDFs); the deliverable client-picker (names+emails)
  // is only for roles that can actually create deliverables.
  const canInvoices = can(admin.role, "invoices:view");
  const canInvoiceEdit = can(admin.role, "invoices:edit");
  if (!can(admin.role, "delivery:edit")) allClients = [];
  if (!canInvoices) orders = orders.map((o) => ({ ...o, invoice: null }));
  // Client list minimisation: phone + order counts only with a reason
  // (clients:edit / orders:view respectively).
  if (!can(admin.role, "clients:edit"))
    clients = clients.map((c) => ({ ...c, phone: null }));
  if (!can(admin.role, "orders:view"))
    clients = clients.map((c) => ({ ...c, _count: { ...c._count, orders: 0 } }));
  // Out-of-range page (stale bookmark / rows deleted): land on the last
  // real page instead of an empty list that looks like "no data".
  if (leadTotal > 0 && lp > Math.ceil(leadTotal / PAGE)) {
    lp = Math.ceil(leadTotal / PAGE);
    leads = await db.lead.findMany({ where: leadWhere, orderBy: { createdAt: "desc" }, skip: (lp - 1) * PAGE, take: PAGE });
  }
  if (orderTotal > 0 && op > Math.ceil(orderTotal / PAGE)) {
    op = Math.ceil(orderTotal / PAGE);
    orders = await db.order.findMany({ where: orderWhere, orderBy: { createdAt: "desc" }, skip: (op - 1) * PAGE, take: PAGE, include: { invoice: true, user: { select: { id: true, name: true, email: true, phone: true } } } });
    if (!canInvoices) orders = orders.map((o) => ({ ...o, invoice: null }));
  }
  // Params preserved across chips and pagers (filters + every list's page,
  // so paging one list never resets another). Search resets pages on purpose.
  const params: Record<string, string> = {
    tab,
    ...(q ? { q } : {}), ...(ls ? { ls } : {}), ...(os ? { os } : {}), ...(ts ? { ts } : {}), ...(view ? { view } : {}),
    ...(lp > 1 ? { lp: String(lp) } : {}), ...(op > 1 ? { op: String(op) } : {}),
    ...(tp > 1 ? { tp: String(tp) } : {}), ...(cp > 1 ? { cp: String(cp) } : {}),
    ...(dp > 1 ? { dp: String(dp) } : {}), ...(delp > 1 ? { delp: String(delp) } : {}),
  };
  const countOf = (rows: { status: string; _count: { status: number } }[], status: string) =>
    rows.find((r) => r.status === status)?._count.status ?? 0;
  const totalOf = (rows: { status: string; _count: { status: number } }[]) =>
    rows.reduce((sum, r) => sum + r._count.status, 0);
  return (
    <div className="rise min-w-0 max-w-full">
      <HashScroll tabs={["leads", "orders", "delivery", "deliverables", "domains", "clients"]} />
      <div className="mt-1 border-b border-line pb-2">
        <Eyebrow>Admin · CRM</Eyebrow>
        <h1 className="display-md mt-0.5">CRM</h1>
<p className="mt-0.5 truncate text-[13px] text-ink-soft" title="Counts here are all records (real + demo + test/QA, so the team can reach every record); Overview and Analytics headline counts are real only.">Leads, orders, delivery and domains — one queue. Counts: <strong className="font-semibold text-ink">all records</strong> (real + demo + test/QA); Overview/Analytics: real only.</p>
      </div>
      {sp.error && <div className="mt-2"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-2"><Notice>{sp.notice}</Notice></div>}
      <div className="mt-2 flex flex-wrap items-end gap-1.5">
        <AdminSearch action="/admin/crm" q={q} placeholder="Search name, email, domain"
          hidden={{ tab, ...(ls ? { ls } : {}), ...(os ? { os } : {}), ...(ts ? { ts } : {}) }} />
        {can(admin.role, "export:view") && (
        <span className="flex flex-wrap gap-2">
          {can(admin.role, "leads:view") && <a href="/admin/export?type=leads" className="inline-flex min-h-10 items-center rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-[13px] font-semibold hover:border-accent hover:text-accent-deep">Export leads CSV</a>}
          {can(admin.role, "orders:view") && <a href="/admin/export?type=orders" className="inline-flex min-h-10 items-center rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-[13px] font-semibold hover:border-accent hover:text-accent-deep">Export orders CSV</a>}
        </span>)}
      </div>

      <nav aria-label="CRM sections"
        className="mt-2 grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-6">
        {([
          ["leads", "Leads", leadTotal, "leads:view"], ["orders", "Orders", orderTotal, "orders:view"],
          ["delivery", "Delivery", taskTotal, "delivery:view"], ["deliverables", "Deliverables", deliverableTotal, "delivery:view"],
          ["domains", "Domains", domainTotal, "domains:view"], ["clients", "Clients", clientTotal, "clients:view"],
        ] as [string, string, number, Parameters<typeof can>[1]][])
          .filter(([, , , perm]) => can(admin.role, perm))
          .map(([id, labelText, count]) => (
          <a key={id} href={`/admin/crm?${new URLSearchParams({ tab: String(id), ...(q ? { q } : {}) })}`}
            aria-current={tab === id ? "page" : undefined}
            className={`panel flex min-h-10 items-center gap-1.5 px-2.5 py-1 transition-colors hover:border-accent ${tab === id ? "border-accent ring-1 ring-accent" : ""}`}>
            <span className="text-base leading-none font-semibold tabular-nums">{count}</span>
            <span className="truncate text-xs font-medium text-ink-soft">{labelText} <span className="text-[10px] font-normal text-ink-faint">· all</span></span>
          </a>
        ))}
      </nav>

      {tab === "leads" && (<section id="leads" className="panel mt-2 min-w-0 scroll-mt-44 sm:scroll-mt-36 p-2.5">
        <h2 className="flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-[15px] font-semibold tracking-tight">Leads & enquiries <span className="text-ink-soft tabular-nums">({sectionLabel(leadTotal, shownClassRows)})</span></h2>
        <FilterChips param="ls" current={ls} params={params} anchor="leads" options={[
          ["", "All records", totalOf(leadByStatus)],
          ["NEW", "New", countOf(leadByStatus, "NEW")],
          ["CONTACTED", "Contacted", countOf(leadByStatus, "CONTACTED")],
          ["QUALIFIED", "Qualified", countOf(leadByStatus, "QUALIFIED")],
          ["PROPOSAL", "Proposal", countOf(leadByStatus, "PROPOSAL")],
          ["CONVERTED", "Converted", countOf(leadByStatus, "CONVERTED")],
          ["LOST", "Lost", countOf(leadByStatus, "LOST")],
        ]} />
        {chipNote}
        <p className="mt-1.5 flex flex-wrap items-center gap-1 text-[13px]">
          <span className="font-semibold text-ink-soft">Saved views:</span>
          {[["", "All leads"], ["new", "New"], ["overdue", "Follow-up overdue"], ["unassigned", "Unassigned"]].map(([v, label]) => (
            <a key={v || "all"} href={`/admin/crm?${new URLSearchParams({ tab: "leads", ...(q ? { q } : {}), ...(v ? { view: v } : {}) })}#leads`}
              aria-current={view === v ? "page" : undefined}
              className={`inline-flex min-h-10 items-center rounded-full border px-2.5 py-0.5 font-semibold ${view === v ? "border-accent bg-accent text-white" : "border-line-strong bg-surface hover:border-accent"}`}>{label}</a>
          ))}
        </p>
        {can(admin.role, "leads:create") && (
          <details className="mt-1.5 rounded-xl border border-line bg-surface-2/60 px-2.5 py-1">
            <summary className="flex min-h-10 cursor-pointer items-center text-[13px] font-semibold text-accent-deep">Add a lead manually (phone / walk-in)</summary>
            <form action={adminCreateLeadAction} className="mt-1.5 flex flex-wrap items-end gap-1.5 pb-1.5">
              <input name="name" required placeholder="Name" aria-label="Lead name" className={`${inputCls} max-w-full w-40 py-1.5 text-[13px]`} />
              <input name="email" type="email" required placeholder="Email" aria-label="Lead email" className={`${inputCls} max-w-full w-52 py-1.5 text-[13px]`} />
              <input name="phone" placeholder="Phone" aria-label="Lead phone" className={`${inputCls} max-w-full w-36 py-1.5 text-[13px]`} />
              <input name="business" placeholder="Business" aria-label="Lead business" className={`${inputCls} max-w-full w-44 py-1.5 text-[13px]`} />
              <input name="interest" placeholder="Interest" aria-label="Lead interest" className={`${inputCls} max-w-full w-36 py-1.5 text-[13px]`} />
              <input name="source" placeholder="Source" aria-label="Lead source" className={`${inputCls} max-w-full w-32 py-1.5 text-[13px]`} />
              <input name="assignee" placeholder="Assignee" aria-label="Lead assignee" className={`${inputCls} max-w-full w-32 py-1.5 text-[13px]`} />
              <input name="message" placeholder="What do they need?" aria-label="Lead message" className={`${inputCls} min-w-0 flex-1 basis-56 py-1.5 text-[13px]`} />
              <button className={btnGhost}>Add lead</button>
            </form>
          </details>
        )}
        {leads.length ? (<>
          <BulkLeadBar />
          <Table className={`${dense} [&_[data-label=Interest]]:col-span-2 [&_[data-label=Select]]:[grid-column:auto]`}>
            <thead><tr><Th><span className="sr-only">Select</span></Th><Th>Lead</Th><Th>Interest</Th><Th>Message</Th><Th>Status / assign</Th></tr></thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id} className="transition-colors hover:bg-surface-2">
                  <Td>
                    {l.status === "NEW" ? (
                      <input type="checkbox" data-bulk-lead value={l.id}
                        aria-label={`Select lead ${l.name}`}
                        className="mt-1 h-5 w-5 accent-[#2563eb]" />
                    ) : <span aria-hidden className="text-ink-faint">—</span>}
                  </Td>
                  <Td>
                    <span className="flex items-start gap-2">
                      <span aria-hidden className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarTone(l.name)}`}>{initialsOf(l.name)}</span>
                      <span className="min-w-0">
                        <Link href={`/admin/crm/leads/${l.id}`} className="font-semibold text-accent-deep hover:underline">{l.name}</Link>
                        {l.userId && <> · <Link href={`/admin/clients/${l.userId}`} className="text-[13px] font-medium text-accent-deep hover:underline">Client profile</Link></>}
                        {l.business && <span className="text-ink-soft"> · {l.business}</span>}
                        <span className="block truncate text-xs text-ink-faint"><a className="hover:text-accent-deep hover:underline" href={`mailto:${l.email}`}>{l.email}</a> · {fmtDate(l.createdAt)} · {l.source}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-1">
                          {l.phone && <>
                            <a href={`https://wa.me/${l.phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer"
                              className="inline-flex min-h-10 items-center rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700">WhatsApp {l.phone}</a>
                            <a href={`tel:${l.phone}`}
                              className="inline-flex min-h-10 items-center rounded-full border border-line-strong bg-surface px-2.5 py-1 text-xs font-semibold hover:border-accent hover:text-accent-deep">Call {l.phone}</a>
                          </>}
                          {l.followUpAt && (l.followUpAt < new Date() && !["CONVERTED", "LOST"].includes(l.status)
                            ? <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">Follow-up overdue · {fmtDate(l.followUpAt)}</span>
                            : <span className="text-xs text-ink-faint">Follow up {fmtDate(l.followUpAt)}</span>)}
                          <details className="min-w-0">
                            <summary className="inline-flex min-h-10 cursor-pointer items-center text-[13px] font-medium text-accent-deep">Timeline</summary>
                            <ol className="mt-1 space-y-0.5 border-l border-line pl-3 text-xs text-ink-soft">
                            <li>{fmtDate(l.createdAt)} · Lead created ({l.source})</li>
                            {eventsOf(l.id).map((e, i) => (
                              <li key={i}>{fmtDate(e.createdAt)} · {e.action.replaceAll("-", " ")} · {e.actor}</li>
                            ))}
                              {l.followUpAt && <li>Follow-up due {fmtDate(l.followUpAt)}</li>}
                            </ol>
                          </details>
                        </span>
                      </span>
                    </span>
                  </Td>
                  <Td>
                    <span className="flex flex-wrap items-center gap-1.5">
                      {l.interest && <span className="inline-flex items-center rounded-full bg-paper-deep px-2 py-0.5 text-[11px] font-semibold text-ink-soft">{l.interest}</span>}
                      <Badge className={LEAD_PILL[l.status] ?? ""}>{l.status.charAt(0) + l.status.slice(1).toLowerCase()}</Badge>
                    </span>
                  </Td>
                  <Td className="max-w-xs"><span className="line-clamp-2 text-[13px] text-ink-soft">{l.message}</span></Td>
                  <Td>
                    <form id={`lead-status-${l.id}`} action={adminLeadStatusAction} className="flex flex-wrap items-center gap-1">
                      <input type="hidden" name="id" value={l.id} />
                      {l.status === "CONVERTED" ? (
                        <span className="inline-flex min-h-10 flex-1 basis-32 items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-[13px] font-semibold text-emerald-800">Converted (paid order)</span>
                      ) : (
                      <select name="status" defaultValue={l.status} className={`${sel} flex-1 basis-32`} aria-label="Lead status">
                        <option value="NEW">New</option><option value="CONTACTED">Contacted</option><option value="QUALIFIED">Qualified</option><option value="PROPOSAL">Proposal sent</option>
                        <option value="LOST">Lost</option>
                      </select>)}
                      <button className={`${btnGhost} whitespace-nowrap`}>Save</button>
                    </form>
                    <div className="flex flex-wrap items-center gap-x-2">
                      <details className="min-w-0 flex-1 basis-40">
                        <summary className="inline-flex min-h-10 cursor-pointer items-center text-[13px] font-medium text-accent-deep">Assignee, follow-up, notes</summary>
                        <span className="mt-1 flex flex-wrap gap-1.5 pb-1">
                          <input form={`lead-status-${l.id}`} name="assignee" defaultValue={l.assignee} placeholder="Assignee" className={`${inputCls} max-w-full w-28 py-1.5 text-[13px]`} />
                          <input form={`lead-status-${l.id}`} name="source" defaultValue={l.source} placeholder="Source" aria-label="Lead source" className={`${inputCls} max-w-full w-28 py-1.5 text-[13px]`} />
                          <input form={`lead-status-${l.id}`} name="followUpAt" type="date" defaultValue={l.followUpAt ? l.followUpAt.toISOString().slice(0,10) : ""} aria-label="Follow-up date" className={`${inputCls} max-w-full w-36 py-1.5 text-[13px]`} />
                          <input form={`lead-status-${l.id}`} name="notes" defaultValue={l.notes} placeholder="Notes" className={`${inputCls} max-w-full w-36 py-1.5 text-[13px]`} />
                        </span>
                      </details>
                    {can(admin.role, "leads:delete") && (
                      <form action={adminDeleteLeadAction} className="mt-1">
                        <input type="hidden" name="id" value={l.id} />
                        <ConfirmButton className="inline-flex min-h-10 items-center text-[13px] font-semibold text-red-700 underline-offset-4 hover:underline"
                          message={`Delete the enquiry from ${l.name}${l.business ? ` (${l.business})` : ""}? The lead, its message and follow-up will be permanently removed. This cannot be undone.`}>
                          Delete enquiry
                        </ConfirmButton>
                      </form>
                    )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </>) : <EmptyState text={q || ls || view ? "No leads match this filter." : "No leads yet. Share the enquiry page so new leads land here."}
          actions={[...(q || ls || view ? [["/admin/crm?tab=leads#leads", "Clear filters"] as [string, string]] : []), ["/contact", "Open enquiry page to share"]]} />}
        <Pager param="lp" page={lp} total={leadTotal} params={params} anchor="leads" />
      </section>)}

      {tab === "orders" && (<section id="orders" className="panel mt-2 min-w-0 scroll-mt-44 sm:scroll-mt-36 p-2.5">
        <h2 className="flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-[15px] font-semibold tracking-tight">Orders & invoices <span className="text-ink-soft tabular-nums">({sectionLabel(orderTotal, shownClassRows)})</span></h2>
        <FilterChips param="os" current={os} params={params} anchor="orders" options={[
          ["", "All records", totalOf(orderByStatus)],
          ["PENDING_PAYMENT", "Pending payment", countOf(orderByStatus, "PENDING_PAYMENT")],
          ["PAID", "Paid", countOf(orderByStatus, "PAID")],
          ["CANCELLED", "Cancelled", countOf(orderByStatus, "CANCELLED")],
          ["REFUNDED", "Refunded", countOf(orderByStatus, "REFUNDED")],
        ]} />
        {chipNote}
        {orders.length ? (
          <Table className={dense}>
            <thead><tr><Th>Client</Th><Th>Item</Th><Th className="text-right">Amount</Th><Th>Status</Th><Th>Invoice</Th><Th>Actions</Th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="transition-colors hover:bg-surface-2">
                  <Td><Link href={`/admin/clients/${o.user.id}`} className="font-semibold text-accent-deep hover:underline">{o.user.name}</Link><span className="block break-all text-xs text-ink-soft">{o.user.email} · {fmtDate(o.createdAt)}{o.testMode ? " · test payment" : ""}</span></Td>
                  <Td>{o.itemName} · {o.billing === "ONE_TIME" ? "One-time" : o.billing.toLowerCase()}</Td>
                  <Td className="text-right font-semibold tabular-nums">{rupees(o.amountPaise)}</Td>
                  <Td><Badge tone={o.status === "PAID" ? "active" : o.status === "PENDING_PAYMENT" ? "pending" : "expired"}>{label(ORDER_LABEL, o.status)}</Badge></Td>
                  <Td>
                    {!canInvoices ? <span className="text-ink-faint">—</span> : o.invoice ? (
                      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <span className="font-mono text-xs whitespace-nowrap">{o.invoice.number}</span>
                        <span className="text-ink-soft">{label(INVOICE_LABEL, o.invoice.status)}</span>
                        <a href={`/admin/invoices/${o.invoice.id}`} className="inline-flex min-h-10 items-center font-semibold whitespace-nowrap text-accent-deep hover:underline">Invoice PDF</a>
                        {canInvoiceEdit && (
                          <form action={adminInvoiceAction} className="flex flex-wrap items-center gap-1">
                            <input type="hidden" name="orderId" value={o.id} />
                            <select name="status" defaultValue={o.invoice.status} className={sel} aria-label="Invoice status">
                              <option value="ISSUED">Issued</option><option value="PAID">Paid</option><option value="VOID">Void invoice</option>
                            </select>
                            <ConfirmButton className={btnGhost} confirmWhenSelect={{ name: "status", value: "VOID" }}
                              message={`Void invoice ${o.invoice.number}? It will no longer count as payable. This cannot be undone here.`}>Save</ConfirmButton>
                          </form>
                        )}
                      </span>
                    ) : canInvoiceEdit ? (
                      <form action={adminInvoiceAction}><input type="hidden" name="orderId" value={o.id} /><button className={btnGhost}>Raise invoice</button></form>
                    ) : <span className="text-ink-faint">—</span>}
                  </Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      {o.status === "PENDING_PAYMENT" && can(admin.role, "refunds:approve") && (
                        <form action={adminOrderAction} className="flex flex-wrap items-center gap-1">
                          <input type="hidden" name="orderId" value={o.id} />
                          <StepUpField id={`stepup-markpaid-${o.id}`} />
                          <button name="action" value="MARK_PAID" className={btnGhost}>Mark paid & activate</button>
                        </form>
                      )}
                      {o.status === "PAID" && can(admin.role, "refunds:approve") && (
                        <form action={adminOrderAction} className="flex flex-wrap items-center gap-1">
                          <input type="hidden" name="orderId" value={o.id} />
                          <StepUpField id={`stepup-refund-${o.id}`} />
                          <ConfirmButton name="action" value="REFUND" className={btnGhost}
                            message={`Refund ${o.itemName} for ${o.user.name} (${rupees(o.amountPaise)}) and revoke access? The invoice will be voided here.`}>Refund &amp; revoke</ConfirmButton>
                        </form>
                      )}
                      {o.status === "PENDING_PAYMENT" && can(admin.role, "orders:edit") && (
                        <form action={adminOrderAction}>
                          <input type="hidden" name="orderId" value={o.id} />
                          <ConfirmButton name="action" value="CANCEL" className={btnGhost}
                            message={`Cancel the pending order ${o.itemName} for ${o.user.name} (${rupees(o.amountPaise)})?`}>Cancel order</ConfirmButton>
                        </form>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <EmptyState text={q || os ? "No orders match this filter." : "No orders yet. Orders appear here when a client buys a plan."}
          actions={[...(q || os ? [["/admin/crm?tab=orders#orders", "Clear filters"] as [string, string]] : []), ["/plans", "View plans to share"], ["/admin/crm?tab=leads#leads", "Work leads"]]} />}
        <Pager param="op" page={op} total={orderTotal} params={params} anchor="orders" />
      </section>)}

      {tab === "delivery" && (<section id="delivery" className="panel mt-2 min-w-0 scroll-mt-44 sm:scroll-mt-36 p-2.5">
        <h2 className="flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-[15px] font-semibold tracking-tight">Service delivery queue <span className="text-ink-soft tabular-nums">({sectionLabel(taskTotal, shownClassRows)})</span></h2>
        <FilterChips param="ts" current={ts} params={params} anchor="delivery" options={[
          ["", "All records", totalOf(taskByStatus)],
          ["SETUP", "Setting up", countOf(taskByStatus, "SETUP")],
          ["IN_PROGRESS", "In progress", countOf(taskByStatus, "IN_PROGRESS")],
          ["WAITING_CLIENT", "Waiting for client", countOf(taskByStatus, "WAITING_CLIENT")],
          ["LIVE", "Live", countOf(taskByStatus, "LIVE")],
        ]} />
        {chipNote}
        {tasks.length ? (
          <Table className={`${dense} [&_[data-label='Status_/_assign_/_client_note']]:col-span-2`}>
            <thead><tr><Th>Client</Th><Th>Service</Th><Th>Status / assign / client note</Th></tr></thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t.id} className="transition-colors hover:bg-surface-2">
                  <Td><Link href={`/admin/clients/${t.user.id}`} className="font-semibold text-accent-deep hover:underline">{t.user.name}</Link><br /><span className="break-all text-ink-soft">{t.user.email}</span></Td>
                  <Td className="break-words">{t.service}</Td>
                  <Td>
                    <form action={adminTaskStatusAction} className="flex flex-wrap items-center gap-1">
                      <input type="hidden" name="id" value={t.id} />
                      <select name="status" defaultValue={t.status} className={sel} aria-label="Delivery status">
                        <option value="SETUP">Setting up</option><option value="IN_PROGRESS">In progress</option>
                        <option value="WAITING_CLIENT">Waiting for client</option><option value="LIVE">Live</option>
                      </select>
                      <input name="assignee" defaultValue={t.assignee} placeholder="Assignee" className={`${inputCls} max-w-full w-28 py-1.5 text-[13px]`} />
                      <select name="deliveryMode" defaultValue={t.deliveryMode} className={sel} aria-label="Who delivers this service">
                        <option value="TEAM">Our team delivers</option><option value="OWNER">Owner delivers</option>
                        <option value="PARTNER">Partner delivers</option><option value="SELF_SERVE">Client self-serve</option>
                      </select>
                      <input name="note" defaultValue={t.note} className={`${inputCls} max-w-full w-64 py-1.5 text-[13px]`} aria-label="Note the client sees" />
                      <button className={btnGhost}>Save</button>
                    </form>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <p className="mt-2 rounded-xl border border-dashed border-line-strong px-3 py-3 text-center text-sm text-ink-soft">No service tasks{ts ? " match this filter" : " yet"}.</p>}
        <Pager param="tp" page={tp} total={taskTotal} params={params} anchor="delivery" />
      </section>)}

      {tab === "deliverables" && (<section id="deliverables" className="panel mt-2 min-w-0 scroll-mt-44 sm:scroll-mt-36 p-2.5">
        <h2 className="flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-[15px] font-semibold tracking-tight">Deliverables for client approval <span className="text-ink-soft tabular-nums">({sectionLabel(deliverableTotal, shownClassRows)})</span></h2>
        {can(admin.role, "delivery:edit") && (
        <form action={adminDeliverableAction} className="mt-2 flex min-w-0 flex-wrap items-end gap-1.5">
          <div className="min-w-0 flex-1 basis-64">
            <MetaLabel as="label" htmlFor="del-client" className="block text-ink-soft">Client</MetaLabel>
            <select id="del-client" name="userId" className={`${sel} mt-1 w-full`} required>
              <option value="">Choose client</option>
              {allClients.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}
            </select>
          </div>
          <div>
            <MetaLabel as="label" htmlFor="del-service" className="block text-ink-soft">Service</MetaLabel>
            <select id="del-service" name="service" className={`${sel} mt-1`}>
              <option value="website">Website</option><option value="whatsapp">WhatsApp</option>
              <option value="social">Social Media</option><option value="ads">Ads</option><option value="geo">GEO / AI</option>
            </select>
          </div>
          <div className="min-w-0 flex-1 basis-56">
            <MetaLabel as="label" htmlFor="del-title" className="block text-ink-soft">Title</MetaLabel>
            <input id="del-title" name="title" required placeholder="For example: 12 social posts for January" className={`${inputCls} mt-1.5 py-1.5 text-[13px]`} />
          </div>
          <div>
            <MetaLabel as="label" htmlFor="del-status" className="block text-ink-soft">Status</MetaLabel>
            <select id="del-status" name="status" className={`${sel} mt-1`}>
              <option value="QUEUED">In queue</option><option value="IN_PROGRESS">In progress</option>
              <option value="WAITING_APPROVAL">Waiting for approval</option>
            </select>
          </div>
          <div className="min-w-0 flex-1 basis-56">
            <MetaLabel as="label" htmlFor="del-preview" className="block text-ink-soft">Preview link (client opens before approving)</MetaLabel>
            <input id="del-preview" name="previewUrl" type="url" placeholder="https://…" className={`${inputCls} mt-1.5 py-1.5 text-[13px]`} />
          </div>
          <button className={btnGhost}>Add deliverable</button>
        </form>
        )}
        {deliverables.length > 0 ? (
          <Table className={`${dense} [&_[data-label=Status]]:col-span-2 [&_[data-label=Deliverable]]:col-span-2`}>
            <thead><tr><Th>Client</Th><Th>Deliverable</Th><Th>Status</Th></tr></thead>
            <tbody>
              {deliverables.map((d) => (
                <tr key={d.id} className="transition-colors hover:bg-surface-2">
                  <Td><Link href={`/admin/clients/${d.user.id}`} className="font-semibold text-accent-deep hover:underline">{d.user.name}</Link><span className="block break-all text-xs text-ink-soft">{d.user.email}</span></Td>
                  <Td className="break-words">{d.title}<br /><span className="text-ink-soft">{d.service} · {fmtDate(d.createdAt)}{d.note ? ` · ${d.note}` : ""}</span>{d.previewUrl && <><br /><a href={d.previewUrl} target="_blank" rel="noreferrer" className="font-semibold text-accent-deep underline underline-offset-2">Preview link</a></>}</Td>
                  <Td>
                    <form action={adminDeliverableAction} className="flex items-center gap-1">
                      <input type="hidden" name="id" value={d.id} />
                      <input type="hidden" name="title" value={d.title} /><input type="hidden" name="note" value={d.note} /><input type="hidden" name="assignee" value={d.assignee} /><input type="hidden" name="previewUrl" value={d.previewUrl} />
                      {can(admin.role, "delivery:edit") ? (<>
                      <select name="status" defaultValue={d.status} className={sel} aria-label="Deliverable status">
                        {d.status === "APPROVED" && <option value="APPROVED">Approved by client</option>}
                        {d.status === "CHANGES_REQUESTED" && <option value="CHANGES_REQUESTED">Changes requested</option>}
                        {d.status === "DELIVERED" && <option value="DELIVERED">Delivered</option>}
                        {d.status !== "APPROVED" && d.status !== "DELIVERED" && <>
                        {d.status !== "CHANGES_REQUESTED" && <option value="QUEUED">In queue</option>}<option value="IN_PROGRESS">{d.status === "CHANGES_REQUESTED" ? "Rework" : "In progress"}</option>
                        <option value="WAITING_APPROVAL">{d.status === "CHANGES_REQUESTED" ? "Resend for approval" : "Send for approval"}</option></>}
                        {d.status === "APPROVED" && <option value="DELIVERED">Mark delivered</option>}
                      </select>
                      <button className={btnGhost}>Save</button></>) : <Badge>{label(DELIVERABLE_LABEL, d.status)}</Badge>}
                    </form>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <p className="mt-2 rounded-xl border border-dashed border-line-strong px-3 py-3 text-center text-sm text-ink-soft">No deliverables yet.</p>}
        <Pager param="delp" page={delp} total={deliverableTotal} params={params} anchor="deliverables" />
      </section>)}

      {tab === "domains" && (<section id="domains" className="panel mt-2 min-w-0 scroll-mt-44 sm:scroll-mt-36 p-2.5">
        <h2 className="flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-[15px] font-semibold tracking-tight">Domains <span className="text-ink-soft tabular-nums">({sectionLabel(domainTotal, shownClassRows)})</span></h2>
        {domains.length ? (
          <Table className={dense}>
            <thead><tr><Th>Domain</Th><Th>Client</Th><Th>Status</Th><Th>Manage</Th></tr></thead>
            <tbody>
              {domains.map((d) => (
                <tr key={d.id} className="transition-colors hover:bg-surface-2">
                  <Td><span className="font-mono text-[13px] font-medium break-all">{d.host}</span> <span className="text-xs text-ink-soft">{d.kind}{d.provider ? ` · ${d.provider}` : ""}{d.checkNote ? ` · ${d.checkNote}` : ""}</span></Td>
                  <Td><Link href={`/admin/clients/${d.user.id}`} className="font-semibold text-accent-deep hover:underline">{d.user.name}</Link><span className="block break-all text-xs text-ink-soft">{d.user.email}</span></Td>
                  <Td><Badge tone={d.status === "ACTIVE" ? "active" : "pending"}>{label(DOMAIN_LABEL, d.status)}</Badge></Td>
                  <Td>
                    {can(admin.role, "domains:edit") ? (
                    <div className="flex flex-wrap gap-1">
                      {d.status !== "ACTIVE" && (
                        <form action={adminDomainAction}>
                          <input type="hidden" name="id" value={d.id} />
                          <button name="action" value="ACTIVE" className={btnGhost}>Activate</button>
                        </form>
                      )}
                      {d.status === "ACTIVE" && d.kind !== "SUBDOMAIN" && (
                        <form action={adminDomainAction}>
                          <input type="hidden" name="id" value={d.id} />
                          <ConfirmButton name="action" value="PENDING_DNS" className={btnGhost}
                            message={`Deactivate ${d.host}? The client's website will stop answering on this domain until it is activated again.`}>Deactivate</ConfirmButton>
                        </form>
                      )}
                      {can(admin.role, "domains:delete") && (
                      <form action={adminDomainAction}>
                        <input type="hidden" name="id" value={d.id} />
                        <ConfirmButton name="action" value="DELETE" className={btnGhost}
                          message={`Release ${d.host} from ${d.user.name}? This removes the domain record here and cannot be undone.`}>Release domain</ConfirmButton>
                      </form>)}
                    </div>) : <span className="text-ink-faint">View only</span>}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <EmptyState text={q ? "No domains match that search." : "No domains yet. A domain appears here when a client sets one up."}
          actions={[...(q ? [["/admin/crm?tab=domains#domains", "Clear search"] as [string, string]] : []), ["/admin/crm?tab=clients#clients", "View clients"]]} />}
        <Pager param="dp" page={dp} total={domainTotal} params={params} anchor="domains" />
      </section>)}

      {tab === "clients" && (<section id="clients" className="panel mt-2 min-w-0 scroll-mt-44 sm:scroll-mt-36 p-2.5">
        <h2 className="flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-[15px] font-semibold tracking-tight">Clients <span className="text-ink-soft tabular-nums">({sectionLabel(clientTotal, shownClassRows)})</span></h2>
        {clients.length ? (
          <div className="mt-1.5 min-w-0 max-w-full text-[13px] leading-snug [&_td]:py-1 [&_th]:py-1">
            <ClientsTable rows={clients.map((c) => ({ id: c.id, name: c.name + (c.disabled ? " (disabled)" : ""), email: c.email + (c.phone ? ` · ${c.phone}` : ""), services: c.subscriptions.filter((x) => isActive(x)).map((x) => x.currentPeriodEnd <= new Date() ? `${x.plan.name} (grace, renew soon)` : x.plan.name).join(", ") || "—", orders: c._count.orders, sites: c._count.sites, joined: fmtDate(c.createdAt) }))} />
          </div>
        ) : <EmptyState text={q ? "No clients match that search." : "No clients yet. Convert a lead to get the first client."}
          actions={[...(q ? [["/admin/crm?tab=clients#clients", "Clear search"] as [string, string]] : []), ["/admin/crm?tab=leads#leads", "Work leads"], ["/contact", "Open enquiry page to share"]]} />}
        <Pager param="cp" page={cp} total={clientTotal} params={params} anchor="clients" />
      </section>)}
    </div>
  );
}

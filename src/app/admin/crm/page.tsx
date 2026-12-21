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
  assigneeLabel, interestLabel, serviceLabel,
} from "@/lib/revenue";
import { AssigneeSelect, loadAssignableStaff } from "@/components/assignee-select";
export const metadata = { title: "CRM — AgentLuice Admin" };
export const dynamic = "force-dynamic";
const sel = "max-w-full min-w-0 min-h-10 max-sm:min-h-11 rounded-lg border border-line-strong bg-surface px-2 py-1 text-note font-medium";
const dense = "crm-cards mt-1.5 text-note leading-snug [&_td]:py-1 [&_th]:py-1";
// 25/section: only the active tab renders rows (doc 115 split), so a
// fuller page stays light and cuts pager clicks in daily CRM work.
const PAGE = 25;

/** Lead card bits (user screenshot 2026-12-20: profile looked plain/tall).
 *  Avatar initials + colour-by-meaning status pill + one-tap contact. */
const AVATAR_TONES = [
  "bg-accent-soft text-accent-deep", "bg-paper-deep text-ink-soft",
  "bg-warn-soft text-warn", "bg-success-soft text-success",
];
const initialsOf = (name: string) =>
  name.replace(/\(.*?\)/g, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
const avatarTone = (name: string) =>
  AVATAR_TONES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_TONES.length];
const LEAD_PILL: Record<string, string> = {
  NEW: "bg-warn-soft text-warn",
  CONTACTED: "bg-accent-soft text-accent-deep",
  QUALIFIED: "bg-paper-deep text-ink-soft",
  PROPOSAL: "bg-accent-soft text-accent-deep",
  CONVERTED: "bg-success-soft text-success",
  LOST: "bg-danger-soft text-danger",
};
const pageOf = (v?: string) => Math.max(1, Math.min(500, Number(v) || 1));

function Pager({ param, page, total, params, anchor, unit = "all records" }: {
  param: string; page: number; total: number; params: Record<string, string>; anchor: string;
  /** Leads record-class filter relabels the range ("real records") so
      a filtered pager never claims the all-records total. */
  unit?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const current = Math.min(page, pages);
  const from = total === 0 ? 0 : (current - 1) * PAGE + 1;
  const to = Math.min(current * PAGE, total);
  const range = unit === "all records"
    ? `Showing ${from}–${to} of ${total} all records`
    : `Showing ${from}–${to} of ${total} ${unit}`;
  if (pages <= 1) return <p className="mt-2 border-t border-line pt-2 font-mono text-xs text-ink-soft tabular-nums">{range}</p>;
  const href = (p: number) => `/admin/crm?${new URLSearchParams({ ...params, [param]: String(p) })}#${anchor}`;
  return (
    <nav aria-label="Pagination" className="mt-2 flex flex-wrap items-center gap-2 border-t border-line pt-2 text-note">
      {current > 1 && <Link href={href(current - 1)} className={btnGhost}>Previous</Link>}
      <span className="font-mono text-xs text-ink-soft tabular-nums">Page {current} of {pages} · {range}</span>
      {current < pages && <Link href={href(current + 1)} className={btnGhost}>Next</Link>}
    </nav>
  );
}

/** Status facet chips. State lives in searchParams so filters are
 *  shareable/bookmarkable and survive search + pagination. */
function FilterChips({ param, current, options, params, anchor, bare = false }: {
  param: string; current: string;
  options: [string, string, number][];
  params: Record<string, string>; anchor: string;
  /** Bare: caller provides the phone scroll row + fade (leads merges
   *  status chips and saved views into one row to save fold height). */
  bare?: boolean;
}) {
  const href = (value: string) => {
    const next = { ...params };
    if (value) next[param] = value; else delete next[param];
    // Changing a facet resets that list to page 1.
    delete next[{ ls: "lp", os: "op", ts: "tp" }[param] ?? ""];
    const qs = new URLSearchParams(next).toString();
    return `/admin/crm${qs ? `?${qs}` : ""}#${anchor}`;
  };
  const row = (
    <div className={`flex flex-nowrap gap-1 pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0 ${bare
      ? "mt-1.5 shrink-0 overflow-visible max-sm:mt-0 max-sm:pb-0"
      : "snap-x snap-mandatory scroll-px-1 overflow-x-auto pr-10 sm:snap-none sm:pr-0"}`} role="group" aria-label="Filter by status">
      {options.map(([value, labelText, count]) => {
        const active = current === value;
        return (
          <Link key={value || "all"} href={href(value)} aria-current={active ? "true" : undefined}
            className={`inline-flex min-h-10 max-sm:min-h-11 shrink-0 snap-start items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-colors ${active
              ? "border-accent bg-accent text-white"
              : "border-line-strong bg-surface text-ink-soft hover:border-accent hover:text-accent-deep"}`}>
            {labelText}
            <span className={`text-micro font-semibold tabular-nums ${active ? "text-white/85" : "text-ink-faint"}`}>{count}</span>
          </Link>
        );
      })}
    </div>
  );
  if (bare) return row;
  // Phone scroll affordance: right-edge fade + chevron so clipped
  // chips read as "scroll for more", not as truncated labels.
  return (
    <div className="relative mt-1.5">
      {row}
      <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 flex w-10 items-center justify-end bg-gradient-to-l from-surface via-surface/85 to-transparent pr-0.5 text-ink-soft sm:hidden"><span className="flex h-6 w-6 items-center justify-center rounded-full border border-line-strong bg-surface text-sm leading-none font-bold shadow-sm">›</span></span>
    </div>
  );
}


/** Empty list with a next action, never a dead end. */
function EmptyState({ text, actions }: { text: string; actions: [string, string][] }) {
  return (
    <div className="mt-2 rounded-xl border border-dashed border-line-strong px-3 py-3 text-center">
      <p className="text-note text-ink-soft">{text}</p>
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
  // Record-class filter (M5): "" = all records, real first; "real" =
  // real only; "demo" = demo/test only. Classification is JS-side
  // (classifyLead), so ordering/filtering runs over the classifier
  // rows this page already loads for the heading split — heading,
  // chip and nav counts stay all-records exactly as before.
  const cls = pick(sp.cls, ["real", "demo"]);
  const leadClassRows = tab === "leads"
    ? await db.lead.findMany({
        where: leadWhere,
        select: { id: true, createdAt: true, email: true, idemKey: true, name: true, business: true },
      })
    : [];
  const leadClassOf = new Map(leadClassRows.map((r) => [r.id, classifyLead(r)]));
  // Real first; inside each class the existing newest-first sort.
  const orderedLeadIds = [...leadClassRows]
    .sort((a, b) =>
      (leadClassOf.get(a.id) === "real" ? 0 : 1) - (leadClassOf.get(b.id) === "real" ? 0 : 1)
      || b.createdAt.getTime() - a.createdAt.getTime())
    .map((r) => r.id)
    .filter((id) => !cls || (cls === "real") === (leadClassOf.get(id) === "real"));
  let leadDisplayTotal = orderedLeadIds.length;
  const leadPageIds = orderedLeadIds.slice((lp - 1) * PAGE, lp * PAGE);
  const orderSearch = q ? { OR: [{ itemName: ci(q) }, { user: { email: ci(q) } }, { user: { name: ci(q) } }] } : {};
  const orderWhere = { ...orderSearch, ...(os ? { status: os } : {}) };
  const taskSearch = q ? { OR: [{ service: ci(q) }, { user: { email: ci(q) } }, { user: { name: ci(q) } }] } : {};
  const taskWhere = { ...taskSearch, ...(ts ? { status: ts } : {}) };
  const deliverableWhere = q ? { OR: [{ title: ci(q) }, { service: ci(q) }, { user: { email: ci(q) } }, { user: { name: ci(q) } }] } : {};
  const clientWhere = { role: "CLIENT", ...(q ? { OR: [{ name: ci(q) }, { email: ci(q) }] } : {}) };
  const domainWhere = { ...(q ? { host: ci(q) } : {}), ...(sp.ds === "pending" ? { status: { in: ["PENDING_DNS", "PENDING_REGISTRATION"] } } : {}) };
  let [
    leads, leadTotal, orders, orderTotal, clients, clientTotal,
    tasks, taskTotal, domains, domainTotal, deliverables, deliverableTotal, allClients,
    leadByStatus, orderByStatus, taskByStatus, classRows,
  ] = await Promise.all([
    tab === "leads" ? db.lead.findMany({ where: { id: { in: leadPageIds } } })
      .then((rows) => leadPageIds.flatMap((id) => rows.filter((r) => r.id === id))) : Promise.resolve([]),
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
    tab === "deliverables" ? db.serviceDeliverable.findMany({ where: deliverableWhere, orderBy: { createdAt: "desc" }, skip: (delp - 1) * PAGE, take: PAGE, include: { user: { select: { id: true, name: true, email: true } } } }) : Promise.resolve([]),
    db.serviceDeliverable.count({ where: deliverableWhere }),
    tab === "deliverables" ? db.user.findMany({ where: { role: "CLIENT" }, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, name: true, email: true } }) : Promise.resolve([]),
    tab === "leads" ? db.lead.groupBy({ by: ["status"], where: leadSearch, _count: { status: true } }) : Promise.resolve([]),
    tab === "orders" ? db.order.groupBy({ by: ["status"], where: orderSearch, _count: { status: true } }) : Promise.resolve([]),
    tab === "delivery" ? db.serviceTask.groupBy({ by: ["status"], where: taskSearch, _count: { status: true } }) : Promise.resolve([]),
    // Minimal classifier rows for the ACTIVE tab only (doc 152): CRM
    // lists/totals/chips/pagers are all-records (demo/test stay
    // reachable for the team) and are labelled as such, with the
    // real-only breakdown next to the active section total so they
    // never contradict Overview/Analytics headline counts.
    tab === "leads" ? Promise.resolve(partitionByClass(leadClassRows, classifyLead))
    : tab === "orders" ? db.order.findMany({ where: orderWhere, select: { testMode: true, paymentRef: true, idemKey: true, user: { select: { email: true } } } }).then((rows) => partitionByClass(rows, classifyOrder))
    : tab === "delivery" ? db.serviceTask.findMany({ where: taskWhere, select: { user: { select: { email: true } } } }).then((rows) => partitionByClass(rows, classifyTask))
    : tab === "deliverables" ? db.serviceDeliverable.findMany({ where: deliverableWhere, select: { title: true, user: { select: { email: true } } } }).then((rows) => partitionByClass(rows, classifyDeliverable))
    : tab === "domains" ? db.domain.findMany({ where: domainWhere, select: { host: true, user: { select: { email: true } } } }).then((rows) => partitionByClass(rows, classifyDomain))
    : db.user.findMany({ where: clientWhere, select: { email: true } }).then((rows) => partitionByClass(rows, (c) => classifyEmail(c.email))),
  ]);
  // Nav-card counts are UNFILTERED all-records totals: searching or
  // status-filtering a list must never move the section cards (C-06).
  // The section heading below carries the filtered total + real split.
  const [navLeads, navOrders, navTasks, navDeliverables, navDomains, navClients] = await Promise.all([
    db.lead.count(), db.order.count(), db.serviceTask.count(),
    db.serviceDeliverable.count(), db.domain.count(),
    db.user.count({ where: { role: "CLIENT" } }),
  ]);
  const sectionLabel = (total: number, parts: Record<RecordClass, unknown[]>) =>
    `${total} all records · ${parts.real.length} real${classNote(parts.demo.length, parts.test.length, "included")}`;
  const chipNote = (
    <p className="mt-1 hidden text-micro leading-snug text-ink-soft sm:block" title="Chip counts are all records within the current search (demo/test included). Overview and Analytics headline counts are real only, so they can be lower.">Chips: all records in current search (demo/test included); Overview/Analytics headlines are real only.</p>
  );
  // RBAC read gate (docs/48): sections a role cannot view are scrubbed
  // server-side — no PII, counts or rows reach the HTML (direct URL safe).
  if (!can(admin.role, "leads:view")) { leads = []; leadTotal = 0; leadByStatus = []; leadDisplayTotal = 0; }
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
  const canEditLeads = can(admin.role, "leads:edit");
  const canEditDelivery = can(admin.role, "delivery:edit");
  const [leadStaff, deliveryStaff] = await Promise.all([
    tab === "leads" && (canEditLeads || can(admin.role, "leads:create"))
      ? loadAssignableStaff("leads:edit") : Promise.resolve([]),
    tab === "delivery" && canEditDelivery
      ? loadAssignableStaff("delivery:edit") : Promise.resolve([]),
  ]);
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
  if (leadDisplayTotal > 0 && lp > Math.ceil(leadDisplayTotal / PAGE)) {
    lp = Math.ceil(leadDisplayTotal / PAGE);
    const ids = orderedLeadIds.slice((lp - 1) * PAGE, lp * PAGE);
    const rows = await db.lead.findMany({ where: { id: { in: ids } } });
    leads = ids.flatMap((id) => rows.filter((r) => r.id === id));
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
    ...(q ? { q } : {}), ...(ls ? { ls } : {}), ...(os ? { os } : {}), ...(ts ? { ts } : {}), ...(view ? { view } : {}), ...(cls ? { cls } : {}),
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
      <div className="mt-1 border-b border-line pb-1.5 sm:pb-2">
        <Eyebrow className="hidden sm:block">Admin · CRM</Eyebrow>
        <h1 className="display-md mt-0.5">CRM</h1>
        <p className="mt-0.5 hidden text-note leading-snug text-ink-soft sm:block" title="Counts here are all records (real + demo + test/QA, so the team can reach every record); Overview and Analytics headline counts are real only.">
          One queue for leads, orders, delivery and domains. Counts: <strong className="font-semibold text-ink">all records</strong> (real + demo + test/QA)<span className="hidden sm:inline">; Overview/Analytics: real only</span>.
        </p>
      </div>
      {sp.error && <div className="mt-2"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-2"><Notice>{sp.notice}</Notice></div>}
      <div className="mt-2 flex flex-wrap items-end gap-1.5">
        {/* Phone fold budget: search shares one row with the Export
            door and its label is hidden, so leads reach the first
            viewport. Desktop keeps label + inline export buttons. */}
        <div className="min-w-0 flex-1 [&>form]:w-full [&_label]:hidden max-sm:[&_input]:min-h-11 sm:[&_label]:block">
          <AdminSearch action="/admin/crm" q={q} placeholder="Name, email"
            hidden={{ tab, ...(ls ? { ls } : {}), ...(os ? { os } : {}), ...(ts ? { ts } : {}), ...(view ? { view } : {}), ...(cls ? { cls } : {}) }} />
        </div>
        {can(admin.role, "export:view") && (can(admin.role, "leads:view") || can(admin.role, "orders:view")) && (<>
          <details className="relative sm:hidden">
            <summary className="inline-flex min-h-10 max-sm:min-h-11 cursor-pointer list-none items-center rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-note font-semibold [&::-webkit-details-marker]:hidden">Export</summary>
            <span className="absolute right-0 z-20 mt-1 flex w-48 flex-col gap-1 rounded-xl border border-line bg-surface p-1.5 shadow-lg">
              {can(admin.role, "leads:view") && <a href="/admin/export?type=leads" className="inline-flex min-h-11 items-center rounded-lg px-2.5 py-1 text-note font-semibold hover:bg-surface-2 hover:text-accent-deep">Export leads CSV</a>}
              {can(admin.role, "orders:view") && <a href="/admin/export?type=orders" className="inline-flex min-h-11 items-center rounded-lg px-2.5 py-1 text-note font-semibold hover:bg-surface-2 hover:text-accent-deep">Export orders CSV</a>}
            </span>
          </details>
          <span className="hidden flex-wrap gap-2 sm:flex">
            {can(admin.role, "leads:view") && <a href="/admin/export?type=leads" className="inline-flex min-h-10 items-center rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-note font-semibold hover:border-accent hover:text-accent-deep">Export leads CSV</a>}
            {can(admin.role, "orders:view") && <a href="/admin/export?type=orders" className="inline-flex min-h-10 items-center rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-note font-semibold hover:border-accent hover:text-accent-deep">Export orders CSV</a>}
          </span>
        </>)}
      </div>

      <div className="relative max-sm:mt-1.5 sm:contents">
      <nav aria-label="CRM sections"
        className="mt-2 grid grid-cols-3 gap-1 max-sm:mt-0 lg:grid-cols-6">
        {([
          ["leads", "Leads", navLeads, "leads:view"], ["orders", "Orders", navOrders, "orders:view"],
          ["delivery", "Delivery", navTasks, "delivery:view"], ["deliverables", "Deliverables", navDeliverables, "delivery:view"],
          ["domains", "Domains", navDomains, "domains:view"], ["clients", "Clients", navClients, "clients:view"],
        ] as [string, string, number, Parameters<typeof can>[1]][])
          .filter(([, , , perm]) => can(admin.role, perm))
          .map(([id, labelText, count]) => (
          <a key={id} href={`/admin/crm?${new URLSearchParams({ tab: String(id), ...(q ? { q } : {}) })}`}
            aria-current={tab === id ? "page" : undefined}
            className={`panel flex min-h-10 max-sm:min-h-11 items-center gap-1.5 px-2.5 py-1 max-sm:px-2 whitespace-nowrap transition-colors hover:border-accent ${tab === id ? "border-accent ring-1 ring-accent" : ""}`}>
            <span className="text-body leading-none font-semibold tabular-nums">{count}</span>
            <span className="min-w-0 text-xs font-medium whitespace-nowrap text-ink-soft">{labelText} <span className="hidden text-micro font-normal text-ink-faint sm:inline">· all records</span></span>
          </a>
        ))}
      </nav>
      
      </div>

      {tab === "leads" && (<section id="leads" className="panel mt-2 min-w-0 scroll-mt-44 p-2.5 max-sm:mt-1.5 max-sm:p-2 sm:scroll-mt-36">
        <h2 className="flex flex-wrap items-baseline gap-x-2 border-b border-line pb-1.5 text-body font-semibold tracking-tight max-sm:pb-1">Leads & enquiries <span className="text-note text-ink-soft tabular-nums sm:hidden">({leadTotal} all · {shownClassRows.real.length} real · {shownClassRows.demo.length + shownClassRows.test.length} demo/test)</span><span className="hidden text-ink-soft tabular-nums sm:inline">({sectionLabel(leadTotal, shownClassRows)})</span></h2>
        <div className="relative max-sm:mt-1.5 sm:contents">
        <div className="flex flex-col gap-1 max-sm:pb-0.5 sm:contents"><div className="flex snap-x snap-mandatory scroll-px-1 items-center gap-1 overflow-x-auto pr-10 sm:contents">
        <FilterChips bare param="ls" current={ls} params={params} anchor="leads" options={[
          ["", "All records", totalOf(leadByStatus)],
          ["NEW", "New", countOf(leadByStatus, "NEW")],
          ["CONTACTED", "Contacted", countOf(leadByStatus, "CONTACTED")],
          ["QUALIFIED", "Qualified", countOf(leadByStatus, "QUALIFIED")],
          ["PROPOSAL", "Proposal", countOf(leadByStatus, "PROPOSAL")],
          ["CONVERTED", "Converted", countOf(leadByStatus, "CONVERTED")],
          ["LOST", "Lost", countOf(leadByStatus, "LOST")],
        ]} />
        {chipNote}
        <p className="mt-1 flex shrink-0 flex-nowrap items-center gap-1 overflow-visible text-note max-sm:mt-0 sm:mt-1.5 sm:flex-wrap sm:pb-0">
          <span className="shrink-0 font-semibold text-ink-soft"><span className="sm:hidden">Views:</span><span className="hidden sm:inline">Saved views:</span></span>
          {[["", "All leads"], ["new", "New"], ["overdue", "Follow-up overdue"], ["unassigned", "Unassigned"]].map(([v, label]) => (
            <a key={v || "all"} href={`/admin/crm?${new URLSearchParams({ tab: "leads", ...(q ? { q } : {}), ...(v ? { view: v } : {}), ...(cls ? { cls } : {}) })}#leads`}
              aria-current={view === v ? "page" : undefined}
              className={`inline-flex min-h-10 max-sm:min-h-11 shrink-0 snap-start items-center rounded-full border px-2.5 py-0.5 font-semibold whitespace-nowrap ${view === v ? "border-accent bg-accent text-white" : "border-line-strong bg-surface hover:border-accent"}`}>{label}</a>
          ))}
        </p>
        </div>
        {/* Record-class filter: default lists every record with real
            leads first; Real only / Demo+test narrow the list. Counts
            are within the current search/view/status, matching the
            heading split — nav and status-chip counts do not move. */}
        <p className="mt-1 flex shrink-0 flex-nowrap items-center gap-1 overflow-visible text-note max-sm:mt-0 sm:mt-1.5 sm:flex-wrap sm:pb-0" role="group" aria-label="Filter leads by record type">
          <span className="hidden shrink-0 font-semibold text-ink-soft sm:inline">Records:</span>
          {([["", "All · real 1st", leadTotal], ["real", "Real only", shownClassRows.real.length],
             ["demo", "Demo/test", shownClassRows.demo.length + shownClassRows.test.length]] as [string, string, number][]).map(([v, labelText, count]) => (
            <a key={v || "all"} href={`/admin/crm?${new URLSearchParams({ tab: "leads", ...(q ? { q } : {}), ...(ls ? { ls } : {}), ...(view ? { view } : {}), ...(v ? { cls: v } : {}) })}#leads`}
              aria-current={cls === v ? "page" : undefined}
              title={v === "" ? "Every record, real leads first, then newest first" : v === "real" ? "Only real leads (demo/test hidden)" : "Only demo and test/QA leads"}
              className={`inline-flex min-h-10 max-sm:min-h-11 shrink-0 snap-start items-center gap-1 rounded-full border px-2.5 max-sm:px-2 py-0.5 font-semibold whitespace-nowrap ${cls === v ? "border-accent bg-accent text-white" : "border-line-strong bg-surface hover:border-accent"}`}>
              {labelText}
              <span className={`hidden text-micro font-semibold tabular-nums sm:inline ${cls === v ? "text-white/85" : "text-ink-faint"}`}>{count}</span>
            </a>
          ))}
        </p>
        </div>
        <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 flex w-10 items-center justify-end bg-gradient-to-l from-surface via-surface/85 to-transparent pr-0.5 text-ink-soft sm:hidden"><span className="flex h-6 w-6 items-center justify-center rounded-full border border-line-strong bg-surface text-sm leading-none font-bold shadow-sm">›</span></span>
        </div>
        {/* Phone fold budget: bulk bar + add-lead share one compact row
            above the first lead (bulk button stays collapsed until a
            selection exists — see bulk-leads.tsx). Desktop: contents,
            so the original stacked layout is unchanged. */}
        <div className="flex flex-wrap items-start gap-1.5 max-sm:mt-1.5 sm:contents">
        {can(admin.role, "leads:create") && (
          <details open={sp.add === "1"} className="mt-1.5 rounded-xl border border-line bg-surface-2/60 px-2.5 py-1 max-sm:order-2 max-sm:mt-0 max-sm:shrink-0 max-sm:px-2 max-sm:py-0 max-sm:open:basis-full">
            <summary className="flex min-h-10 max-sm:min-h-11 cursor-pointer items-center text-note font-semibold whitespace-nowrap text-accent-deep"><span className="sm:hidden">+ Add lead</span><span className="hidden sm:inline">Add a lead manually (phone / walk-in)</span></summary>
            <form action={adminCreateLeadAction} className="mt-1.5 flex flex-wrap items-end gap-1.5 pb-1.5">
              <input name="name" required placeholder="Name" aria-label="Lead name" className={`${inputCls} max-w-full w-40 py-1.5 text-note`} />
              <input name="email" type="email" required placeholder="Email" aria-label="Lead email" className={`${inputCls} max-w-full w-52 py-1.5 text-note`} />
              <input name="phone" placeholder="Phone" aria-label="Lead phone" className={`${inputCls} max-w-full w-36 py-1.5 text-note`} />
              <input name="business" placeholder="Business" aria-label="Lead business" className={`${inputCls} max-w-full w-44 py-1.5 text-note`} />
              <select name="interest" aria-label="Lead interest" defaultValue="General" className={`${sel} max-w-full w-36`}>
                <option>Website</option><option>WhatsApp</option><option>Social Media</option>
                <option>Ads</option><option value="GEO / AI">Google & AI listing (GEO)</option><option>General</option>
              </select>
              <input name="source" placeholder="Source" aria-label="Lead source" className={`${inputCls} max-w-full w-32 py-1.5 text-note`} />
              <AssigneeSelect staff={leadStaff} ariaLabel="Lead assignee" className={`${sel} max-w-full w-44`} />
              <input name="message" placeholder="What do they need?" aria-label="Lead message" className={`${inputCls} min-w-0 flex-1 basis-56 py-1.5 text-note`} />
              <button className={btnGhost}>Add lead</button>
            </form>
          </details>
        )}
        {leads.length > 0 && <BulkLeadBar />}
        </div>
        {leads.length ? (<>
          {/* Phone card: Interest badges backfill beside Select (row 1)
              instead of taking their own row above Message. */}
          <Table className={`${dense} [&_[data-label=Select]]:[grid-column:auto] max-sm:[&_[data-label=Interest]]:col-start-2 max-sm:[&_[data-label=Interest]]:row-start-1`}>
            <thead><tr><Th><span className="sr-only">Select</span></Th><Th>Lead</Th><Th>Interest</Th><Th>Message</Th><Th>Status / assign</Th></tr></thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id} className="transition-colors hover:bg-surface-2">
                  <Td>
                    {l.status === "NEW" ? (
                      <label className="inline-flex min-h-10 min-w-10 max-sm:min-h-11 max-sm:min-w-11 cursor-pointer items-center justify-center">
                        <input type="checkbox" data-bulk-lead value={l.id}
                          aria-label={`Select lead ${l.name}`}
                          className="h-5 w-5 accent-accent" />
                      </label>
                    ) : <span aria-hidden className="text-ink-faint">—</span>}
                  </Td>
                  <Td>
                    <span className="flex items-start gap-2">
                      <span aria-hidden className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${avatarTone(l.name)}`}>{initialsOf(l.name)}</span>
                      <span className="min-w-0">
                        <Link href={`/admin/crm/leads/${l.id}`} className="font-semibold break-words text-accent-deep hover:underline">{l.name}</Link>
                        {l.userId && <> · <Link href={`/admin/clients/${l.userId}`} className="text-note font-medium text-accent-deep hover:underline">Client profile</Link></>}
                        {l.business && <span className="break-words text-ink-soft"> · {l.business}</span>}
                        <span className="flex flex-wrap gap-x-1 text-xs text-ink-faint"><a className="break-all hover:text-accent-deep hover:underline" href={`mailto:${l.email}`}>{l.email}</a><span className="whitespace-nowrap">· {fmtDate(l.createdAt)} · {l.source}</span></span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-1">
                          {l.phone && <>
                            <a href={`https://wa.me/${l.phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer"
                              className="inline-flex min-h-10 max-sm:min-h-11 items-center rounded-full bg-success px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-white hover:bg-success/90">WhatsApp<span className="hidden sm:inline">&nbsp;{l.phone}</span></a>
                            <a href={`tel:${l.phone}`}
                              className="inline-flex min-h-10 max-sm:min-h-11 items-center rounded-full border border-line-strong bg-surface px-2.5 py-1 text-xs font-semibold whitespace-nowrap hover:border-accent hover:text-accent-deep">Call<span className="hidden sm:inline">&nbsp;{l.phone}</span></a>
                          </>}
                          {l.followUpAt && (l.followUpAt < new Date() && !["CONVERTED", "LOST"].includes(l.status)
                            ? <span className="inline-flex items-center rounded-full bg-danger-soft px-2 py-0.5 text-micro font-bold text-danger">Follow-up overdue · {fmtDate(l.followUpAt)}</span>
                            : <span className="text-xs text-ink-faint">Follow up {fmtDate(l.followUpAt)}</span>)}
                          <details className="min-w-0">
                            <summary className="inline-flex min-h-10 max-sm:min-h-11 cursor-pointer items-center text-note font-medium text-accent-deep">Timeline</summary>
                            <ol className="mt-1 space-y-0.5 border-l border-line pl-3 text-xs text-ink-soft">
                            <li>{fmtDate(l.createdAt)} · Lead created ({l.source})</li>
                            {eventsOf(l.id).map((e, i) => (
                              <li key={i}>{fmtDate(e.createdAt)} · {e.action.replaceAll("-", " ")} · {assigneeLabel(e.actor)}</li>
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
                      {l.interest && <span className="inline-flex items-center rounded-full bg-paper-deep px-2 py-0.5 text-micro font-semibold text-ink-soft">{interestLabel(l.interest)}</span>}
                      <Badge className={LEAD_PILL[l.status] ?? ""}>{l.status.charAt(0) + l.status.slice(1).toLowerCase()}</Badge>
                      {classifyLead(l) === "demo" && <Badge tone="pending">Demo</Badge>}
                      {classifyLead(l) === "test" && <Badge tone="pending">Test/QA</Badge>}
                    </span>
                  </Td>
                  <Td className="max-w-xs"><span className="text-note break-words whitespace-pre-wrap text-ink-soft">{l.message}</span></Td>
                  <Td>
                    {canEditLeads ? (
                    <form id={`lead-status-${l.id}`} action={adminLeadStatusAction} className="flex flex-wrap items-center gap-1">
                      <input type="hidden" name="id" value={l.id} />
                      {l.status === "CONVERTED" ? (<>
                        <input type="hidden" name="status" value="CONVERTED" />
                        <span className="inline-flex min-h-10 max-sm:min-h-11 flex-1 basis-32 items-center rounded-full bg-success-soft px-2.5 py-0.5 text-note font-semibold text-success">Converted (paid order)</span>
                      </>) : (
                      <select name="status" defaultValue={l.status} className={`${sel} flex-1 basis-full max-sm:basis-[calc(50%-2px)] sm:basis-32`} aria-label="Lead status">
                        <option value="NEW">New</option><option value="CONTACTED">Contacted</option><option value="QUALIFIED">Qualified</option><option value="PROPOSAL">Proposal sent</option>
                        <option value="LOST">Lost</option>
                      </select>)}
                      <AssigneeSelect staff={leadStaff} value={l.assignee} ariaLabel={`Assignee for ${l.name}`}
                        className={`${sel} flex-1 basis-full max-sm:basis-[calc(50%-2px)] sm:basis-40`} />
                      <button className={`${btnGhost} whitespace-nowrap`}>Save</button>
                    </form>
                    ) : (
                      <span className="text-note text-ink-soft">{l.assignee ? `Assigned to ${assigneeLabel(l.assignee)}` : "Unassigned"} · view only{l.followUpAt ? ` · follow up ${fmtDate(l.followUpAt)}` : ""}{l.notes ? ` · ${l.notes}` : ""}</span>
                    )}
                    <div className="flex flex-wrap items-center gap-x-2">
                      {canEditLeads && (
                      <details className="min-w-0 flex-1 basis-40">
                        <summary className="inline-flex min-h-10 max-sm:min-h-11 cursor-pointer items-center text-note font-medium whitespace-nowrap text-accent-deep"><span className="sm:hidden">Follow-up / notes</span><span className="hidden sm:inline">Follow-up, source, notes</span></summary>
                        <span className="mt-1 flex flex-wrap gap-1.5 pb-1">
                          <input form={`lead-status-${l.id}`} name="source" defaultValue={l.source} placeholder="Source" aria-label="Lead source" className={`${inputCls} max-w-full w-28 py-1.5 text-note`} />
                          <input form={`lead-status-${l.id}`} name="followUpAt" type="date" defaultValue={l.followUpAt ? l.followUpAt.toISOString().slice(0,10) : ""} aria-label="Follow-up date" className={`${inputCls} max-w-full w-36 py-1.5 text-note`} />
                          <input form={`lead-status-${l.id}`} name="notes" defaultValue={l.notes} placeholder="Notes" aria-label="Lead notes" className={`${inputCls} max-w-full w-36 py-1.5 text-note`} />
                        </span>
                      </details>)}
                    {can(admin.role, "leads:delete") && (
                      <form action={adminDeleteLeadAction} className="mt-1">
                        <input type="hidden" name="id" value={l.id} />
                        <ConfirmButton className="inline-flex min-h-10 max-sm:min-h-11 items-center text-note font-semibold whitespace-nowrap text-danger underline-offset-4 hover:underline"
                          message={`Delete the enquiry from ${l.name}${l.business ? ` (${l.business})` : ""}? The lead, its message and follow-up will be permanently removed. This cannot be undone.`}>
                          <span className="sm:hidden">Delete</span><span className="hidden sm:inline">Delete enquiry</span>
                        </ConfirmButton>
                      </form>
                    )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </>) : <EmptyState text={cls === "real" && leadTotal > 0
            ? `No real leads match — the ${leadTotal} lead${leadTotal === 1 ? "" : "s"} here ${leadTotal === 1 ? "is" : "are"} demo/test.`
            : cls === "demo" && leadTotal > 0
              ? "No demo/test leads match — every lead here is real."
              : q || ls || view || cls ? "No leads match this filter." : "No leads yet. Share the enquiry page so new leads land here."}
          actions={[...(q || ls || view || cls ? [["/admin/crm?tab=leads#leads", "Clear filters"] as [string, string]] : []), ["/contact", "Open enquiry page to share"]]} />}
        <Pager param="lp" page={lp} total={leadDisplayTotal} params={params} anchor="leads"
          unit={cls === "real" ? "real records" : cls === "demo" ? "demo/test records" : "all records"} />
      </section>)}

      {tab === "orders" && (<section id="orders" className="panel mt-2 min-w-0 scroll-mt-44 sm:scroll-mt-36 p-2.5">
        <h2 className="flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-body font-semibold tracking-tight">Orders & invoices <span className="text-ink-soft tabular-nums">({sectionLabel(orderTotal, shownClassRows)})</span></h2>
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
        <h2 className="flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-body font-semibold tracking-tight">Service delivery queue <Link href="/admin/delivery" className="text-note font-semibold text-accent-deep hover:underline">Open Delivery board →</Link> <span className="text-ink-soft tabular-nums">({sectionLabel(taskTotal, shownClassRows)})</span></h2>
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
                  <Td className="break-words">{serviceLabel(t.service)}</Td>
                  <Td>
                    {canEditDelivery ? (
                    <form action={adminTaskStatusAction} className="flex flex-wrap items-center gap-1">
                      <input type="hidden" name="id" value={t.id} />
                      <select name="status" defaultValue={t.status} className={sel} aria-label="Delivery status">
                        <option value="SETUP">Setting up</option><option value="IN_PROGRESS">In progress</option>
                        <option value="WAITING_CLIENT">Waiting for client</option><option value="LIVE">Live</option>
                      </select>
                      <AssigneeSelect staff={deliveryStaff} value={t.assignee} ariaLabel={`Assignee for ${t.user.name}`}
                        className={`${sel} max-w-full w-44`} />
                      <select name="deliveryMode" defaultValue={t.deliveryMode} className={sel} aria-label="Who delivers this service">
                        <option value="TEAM">Our team delivers</option><option value="OWNER">Owner delivers</option>
                        <option value="PARTNER">Partner delivers</option><option value="SELF_SERVE">Client self-serve</option>
                      </select>
                      <input name="note" defaultValue={t.note} className={`${inputCls} max-w-full w-64 py-1.5 text-note`} aria-label="Note the client sees" />
                      <button className={btnGhost}>Save</button>
                    </form>
                    ) : (
                      <span className="text-note text-ink-soft">{label(TASK_LABEL, t.status)}{t.assignee ? ` · ${assigneeLabel(t.assignee)}` : " · Unassigned"} · view only{t.note ? ` · ${t.note}` : ""}</span>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <p className="mt-2 rounded-xl border border-dashed border-line-strong px-3 py-3 text-center text-note text-ink-soft">No service tasks{ts ? " match this filter" : " yet"}.</p>}
        <Pager param="tp" page={tp} total={taskTotal} params={params} anchor="delivery" />
      </section>)}

      {tab === "deliverables" && (<section id="deliverables" className="panel mt-2 min-w-0 scroll-mt-44 sm:scroll-mt-36 p-2.5">
        <h2 className="flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-body font-semibold tracking-tight">Deliverables for client approval <Link href="/admin/delivery" className="text-note font-semibold text-accent-deep hover:underline">Open Delivery board →</Link> <span className="text-ink-soft tabular-nums">({sectionLabel(deliverableTotal, shownClassRows)})</span></h2>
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
              <option value="social">Social Media</option><option value="ads">Ads</option><option value="geo">Google & AI listing (GEO)</option>
            </select>
          </div>
          <div className="min-w-0 flex-1 basis-56">
            <MetaLabel as="label" htmlFor="del-title" className="block text-ink-soft">Title</MetaLabel>
            <input id="del-title" name="title" required placeholder="For example: 12 social posts for January" className={`${inputCls} mt-1.5 py-1.5 text-note`} />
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
            <input id="del-preview" name="previewUrl" type="url" placeholder="https://…" className={`${inputCls} mt-1.5 py-1.5 text-note`} />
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
                  <Td className="break-words">{d.title}<br /><span className="text-ink-soft">{serviceLabel(d.service)} · {fmtDate(d.createdAt)}{d.note ? ` · ${d.note}` : ""}</span>{d.previewUrl && <><br /><a href={d.previewUrl} target="_blank" rel="noreferrer" className="font-semibold text-accent-deep underline underline-offset-2">Preview link</a></>}</Td>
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
        ) : <p className="mt-2 rounded-xl border border-dashed border-line-strong px-3 py-3 text-center text-note text-ink-soft">No deliverables yet.</p>}
        <Pager param="delp" page={delp} total={deliverableTotal} params={params} anchor="deliverables" />
      </section>)}

      {tab === "domains" && (<section id="domains" className="panel mt-2 min-w-0 scroll-mt-44 sm:scroll-mt-36 p-2.5">
        <h2 className="flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-body font-semibold tracking-tight">Domains <span className="text-ink-soft tabular-nums">({sectionLabel(domainTotal, shownClassRows)})</span></h2>
        {domains.length ? (
          <Table className={dense}>
            <thead><tr><Th>Domain</Th><Th>Client</Th><Th>Status</Th><Th>Manage</Th></tr></thead>
            <tbody>
              {domains.map((d) => (
                <tr key={d.id} className="transition-colors hover:bg-surface-2">
                  <Td><span className="font-mono text-note font-medium break-all">{d.host}</span> <span className="text-xs text-ink-soft">{d.kind}{d.provider ? ` · ${d.provider}` : ""}{d.checkNote ? ` · ${d.checkNote}` : ""}</span></Td>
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
        <h2 className="flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-body font-semibold tracking-tight">Clients <Link href="/admin/clients" className="text-note font-semibold text-accent-deep hover:underline">Open Clients page →</Link> <span className="text-ink-soft tabular-nums">({sectionLabel(clientTotal, shownClassRows)})</span></h2>
        {clients.length ? (
          <div className="mt-1.5 min-w-0 max-w-full text-note leading-snug [&_td]:py-1 [&_th]:py-1">
            <ClientsTable rows={clients.map((c) => ({ id: c.id, name: c.name + (c.disabled ? " (disabled)" : ""), email: c.email + (c.phone ? ` · ${c.phone}` : ""), services: c.subscriptions.filter((x) => isActive(x)).map((x) => x.currentPeriodEnd <= new Date() ? `${x.plan.name} (grace, renew soon)` : x.plan.name).join(", ") || "—", orders: c._count.orders, sites: c._count.sites, joined: fmtDate(c.createdAt) }))} />
          </div>
        ) : <EmptyState text={q ? "No clients match that search." : "No clients yet. Convert a lead to get the first client."}
          actions={[...(q ? [["/admin/crm?tab=clients#clients", "Clear search"] as [string, string]] : []), ["/admin/crm?tab=leads#leads", "Work leads"], ["/contact", "Open enquiry page to share"]]} />}
        <Pager param="cp" page={cp} total={clientTotal} params={params} anchor="clients" />
      </section>)}
    </div>
  );
}

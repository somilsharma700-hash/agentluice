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
import { Badge, Notice, Table, Th, Td, inputCls, btnGhost, MetaLabel } from "@/components/ui";
import { ChevronDown } from "lucide-react";
import nextDynamic from "next/dynamic";
const ClientsTable = nextDynamic(() => import("@/components/admin-bits").then((m) => m.ClientsTable), { loading: () => <div aria-hidden className="skeleton mt-3 h-48 rounded-2xl" /> });
import { AdminSearch } from "@/components/admin-controls";
import { BulkLeadBar } from "./bulk-leads";
import { can } from "@/lib/rbac";
import { StepUpField } from "@/components/step-up-field";
import { ConfirmButton } from "@/components/admin-confirm";
import { adminCreateLeadAction } from "@/lib/admin-actions";
import { AutoSubmitField, InlineStatusSelect, UndoDeleteLead } from "@/components/admin-patterns";
import { istRangeStart } from "@/lib/report-period";
import { HashScroll } from "@/components/hash-scroll";
import {
  partitionByClass, classifyLead, classifyOrder, classifyEmail,
  classifyTask, classifyDomain, classifyDeliverable, classNote, type RecordClass,
  assigneeLabel, interestLabel, serviceLabel,
} from "@/lib/revenue";
import { AssigneeSelect, loadAssignableStaff } from "@/components/assignee-select";
import { leadScore, leadStaleDays } from "@/lib/workflow";
import { ScorePill } from "@/components/workflow-bits";
// Tab-aware title: the Domains tab (and every other tab) names
// itself in the browser tab instead of always reading "CRM".
export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const titles: Record<string, string> = {
    leads: "Leads", orders: "Orders & invoices", delivery: "Delivery",
    deliverables: "Deliverables", domains: "Domains", clients: "Clients",
  };
  const name = titles[sp.tab ?? ""] ?? "CRM";
  return { title: `${name} — AgentLuice Admin` };
}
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

function Pager({ param, page, total, params, anchor, unit = "records" }: {
  param: string; page: number; total: number; params: Record<string, string>; anchor: string;
  /** Leads record-class filter relabels the range ("real records") so
      a filtered pager never claims the all-records total. */
  unit?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const current = Math.min(page, pages);
  const from = total === 0 ? 0 : (current - 1) * PAGE + 1;
  const to = Math.min(current * PAGE, total);
  const range = unit === "records"
    ? `Showing ${from}–${to} of ${total} records`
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
function FilterChips({ param, current, options, params, anchor, bare = false, clear = [] }: {
  param: string; current: string;
  options: [string, string, number][];
  params: Record<string, string>; anchor: string;
  /** Params this facet replaces (e.g. status chips clear the queue
      view, so All/New never appear twice in the merged row). */
  clear?: string[];
  /** Bare: caller provides the phone scroll row + fade (leads merges
   *  status chips and saved views into one row to save fold height). */
  bare?: boolean;
}) {
  const href = (value: string) => {
    const next = { ...params };
    for (const k of clear) delete next[k];
    if (value) next[param] = value; else delete next[param];
    // Changing a facet resets that list to page 1.
    delete next[{ ls: "lp", os: "op", ts: "tp" }[param] ?? ""];
    const qs = new URLSearchParams(next).toString();
    return `/admin/crm${qs ? `?${qs}` : ""}#${anchor}`;
  };
  const row = (
    <div className={`flex flex-nowrap gap-1 pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0 ${bare
      ? "shrink-0 overflow-visible pb-0"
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


/** Date preset chips (IST boundaries): All time / Today / Last 7
 *  days / Last 30 days. Bare fragment — the caller merges it into
 *  the single filter row with status/queue chips. */
function RangeChips({ current, params, anchor }: {
  current: string; params: Record<string, string>; anchor: string;
}) {
  const href = (value: string) => {
    const next = { ...params };
    if (value) next.range = value; else delete next.range;
    delete next.lp; delete next.op;
    return `/admin/crm?${new URLSearchParams(next)}#${anchor}`;
  };
  return (
    <span className="flex shrink-0 items-center gap-1" role="group" aria-label="Filter by date, India time">
      <span aria-hidden className="mx-0.5 h-6 w-px shrink-0 bg-line-strong" />
      <span className="shrink-0 text-note font-semibold text-ink-soft">Date (IST):</span>
      {([["", "All time"], ["today", "Today"], ["7d", "Last 7 days"], ["30d", "Last 30 days"]] as [string, string][]).map(([value, labelText]) => (
        <Link key={value || "all"} href={href(value)} aria-current={current === value ? "true" : undefined}
          className={`inline-flex min-h-10 max-sm:min-h-11 shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-colors ${current === value
            ? "border-accent bg-accent text-white"
            : "border-line-strong bg-surface text-ink-soft hover:border-accent hover:text-accent-deep"}`}>{labelText}</Link>
      ))}
    </span>
  );
}

/** Work-queue chips for leads. Only the queues that are not already
 *  a status chip (Follow-up overdue, Unassigned) — All and New live
 *  in the status chips, never duplicated as a second row. */
function QueueChips({ view, params }: { view: string; params: Record<string, string> }) {
  const href = (value: string) => {
    const next = { ...params };
    delete next.ls; delete next.lp;
    if (value) next.view = value; else delete next.view;
    return `/admin/crm?${new URLSearchParams(next)}#leads`;
  };
  return (
    <span className="flex shrink-0 items-center gap-1" role="group" aria-label="Lead work queues">
      <span aria-hidden className="mx-0.5 h-6 w-px shrink-0 bg-line-strong" />
      {([["overdue", "Follow-up overdue"], ["unassigned", "Unassigned"]] as [string, string][]).map(([value, labelText]) => (
        <Link key={value} href={href(view === value ? "" : value)}
          aria-current={view === value ? "true" : undefined}
          aria-pressed={view === value}
          className={`inline-flex min-h-10 max-sm:min-h-11 shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-colors ${view === value
            ? "border-accent bg-accent text-white"
            : "border-line-strong bg-surface text-ink-soft hover:border-accent hover:text-accent-deep"}`}>{labelText}</Link>
      ))}
    </span>
  );
}

/** One merged filter row: phone scrolls sideways with a fade cue,
 *  desktop wraps. First record sits right below it. */
function FilterRow({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="relative mt-1.5">
      <div className="flex snap-x snap-mandatory scroll-px-1 items-center gap-1 overflow-x-auto pr-10 pb-1 sm:flex-wrap sm:snap-none sm:overflow-visible sm:pr-0 sm:pb-0"
        role="group" aria-label={label}>
        {children}
      </div>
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
  // Date presets (filter chips): Today / Last 7 days / Last 30 days on
  // createdAt, shared by the leads and orders lists, state in the URL.
  const range = pick(sp.range, ["today", "7d", "30d"]);
  // IST day boundaries, never the server's timezone.
  const rangeStart = istRangeStart(range);
  const rangeWhere = rangeStart ? { createdAt: { gte: rangeStart } } : {};
  // Saved views (doc 112 R14): one-tap work queues, state in the URL.
  const view = pick(sp.view, ["overdue", "unassigned", "new"]);
  const viewWhere = view === "overdue"
    ? { followUpAt: { lt: new Date() }, status: { notIn: ["CONVERTED", "LOST"] } }
    : view === "unassigned" ? { assignee: "", status: { notIn: ["CONVERTED", "LOST"] } }
    : view === "new" ? { status: "NEW" } : {};
  const leadWhere = { ...leadSearch, ...viewWhere, ...rangeWhere, ...(ls ? { status: ls } : {}) };
  // Record-class filter (M5): "" = all records, real first; "real" =
  // real only; "demo" = demo/test only. Classification is JS-side
  // (classifyLead), so ordering/filtering runs over the classifier
  // rows this page already loads for the heading split — heading,
  // chip and nav counts stay all-records exactly as before.
  const cls: string = ""; // record-class filter removed from UI; all records listed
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
  const orderWhere = { ...orderSearch, ...rangeWhere, ...(os ? { status: os } : {}) };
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
  const sectionLabel = (total: number, _parts?: Record<RecordClass, unknown[]>) => `${total} records`;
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
    ...(q ? { q } : {}), ...(ls ? { ls } : {}), ...(os ? { os } : {}), ...(ts ? { ts } : {}), ...(view ? { view } : {}),
    ...(range ? { range } : {}),
    ...(lp > 1 ? { lp: String(lp) } : {}), ...(op > 1 ? { op: String(op) } : {}),
    ...(tp > 1 ? { tp: String(tp) } : {}), ...(cp > 1 ? { cp: String(cp) } : {}),
    ...(dp > 1 ? { dp: String(dp) } : {}), ...(delp > 1 ? { delp: String(delp) } : {}),
  };
  // Master-detail (desktop): ?lead=<id> opens a detail pane beside the
  // leads list; the full lead page stays one click away. Phone keeps
  // the existing full-page flow (pane + peek links are xl-only).
  const selectedLeadId = tab === "leads" && can(admin.role, "leads:view") ? (sp.lead ?? "").slice(0, 64) : "";
  const selectedLead = selectedLeadId
    ? leads.find((l) => l.id === selectedLeadId)
      ?? await db.lead.findUnique({ where: { id: selectedLeadId } })
    : null;
  const countOf = (rows: { status: string; _count: { status: number } }[], status: string) =>
    rows.find((r) => r.status === status)?._count.status ?? 0;
  const totalOf = (rows: { status: string; _count: { status: number } }[]) =>
    rows.reduce((sum, r) => sum + r._count.status, 0);
  // Filtered export carries every active filter (search, status,
  // work-queue view, IST date range) and says so on the button, so
  // the CSV always matches the rows on screen.
  const leadExportParams = { ...(q ? { q } : {}), ...(ls ? { ls } : {}), ...(view ? { view } : {}), ...(range ? { range } : {}) };
  const orderExportParams = { ...(q ? { q } : {}), ...(os ? { os } : {}), ...(range ? { range } : {}) };
  const leadExportHref = `/admin/export?${new URLSearchParams({ type: "leads", ...leadExportParams })}`;
  const orderExportHref = `/admin/export?${new URLSearchParams({ type: "orders", ...orderExportParams })}`;
  const leadExportLabel = Object.keys(leadExportParams).length ? "Export filtered leads CSV" : "Export leads CSV";
  const orderExportLabel = Object.keys(orderExportParams).length ? "Export filtered orders CSV" : "Export orders CSV";
  const searchPlaceholder = tab === "orders" ? "Client, item or email…"
    : tab === "domains" ? "Domain name…"
    : tab === "clients" ? "Client name or email…"
    : tab === "delivery" || tab === "deliverables" ? "Client, service or title…"
    : "Name, email or phone…";
  return (
    <div className="rise min-w-0 max-w-full">
      <HashScroll tabs={["leads", "orders", "delivery", "deliverables", "domains", "clients"]} />
      <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-b border-line pb-2">
        <h1 className="display-md">CRM</h1>
      </div>
      {sp.error && <div className="mt-2"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-2"><Notice>{sp.notice}</Notice></div>}
      <div className="mt-2 flex flex-wrap items-end gap-1.5">
        {/* Phone fold budget: search shares one row with the Export
            door and its label is hidden, so leads reach the first
            viewport. Desktop keeps label + inline export buttons. */}
        <div className="min-w-0 flex-1 [&>form]:w-full [&_label]:hidden max-sm:[&_form>button]:hidden max-sm:[&_input]:min-h-11 sm:[&_label]:block">
          <AdminSearch action="/admin/crm" q={q} placeholder={searchPlaceholder}
            hidden={{ tab, ...(ls ? { ls } : {}), ...(os ? { os } : {}), ...(ts ? { ts } : {}), ...(view ? { view } : {}), ...(range ? { range } : {}) }} />
        </div>
        {can(admin.role, "export:view") && (can(admin.role, "leads:view") || can(admin.role, "orders:view")) && (<>
          <details className="relative sm:hidden">
            <summary className="inline-flex min-h-10 max-sm:min-h-11 cursor-pointer list-none items-center rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-note font-semibold [&::-webkit-details-marker]:hidden">Export</summary>
            <span className="absolute right-0 z-20 mt-1 flex w-56 flex-col gap-1 rounded-xl border border-line bg-surface p-1.5 shadow-lg">
              {can(admin.role, "leads:view") && <a href={leadExportHref} className="inline-flex min-h-11 items-center rounded-lg px-2.5 py-1 text-note font-semibold hover:bg-surface-2 hover:text-accent-deep">{leadExportLabel}</a>}
              {can(admin.role, "orders:view") && <a href={orderExportHref} className="inline-flex min-h-11 items-center rounded-lg px-2.5 py-1 text-note font-semibold hover:bg-surface-2 hover:text-accent-deep">{orderExportLabel}</a>}
            </span>
          </details>
          <span className="hidden flex-wrap gap-2 sm:flex">
            {can(admin.role, "leads:view") && <a href={leadExportHref} className="inline-flex min-h-10 items-center rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-note font-semibold hover:border-accent hover:text-accent-deep">{leadExportLabel}</a>}
            {can(admin.role, "orders:view") && <a href={orderExportHref} className="inline-flex min-h-10 items-center rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-note font-semibold hover:border-accent hover:text-accent-deep">{orderExportLabel}</a>}
          </span>
        </>)}
      </div>

      <div className="relative max-sm:mt-1.5 sm:contents">
      <nav aria-label="CRM sections"
        className="mt-3 flex gap-1.5 overflow-x-auto pb-1 max-sm:mt-0 max-sm:pr-8 sm:grid sm:grid-cols-3 sm:gap-2 sm:overflow-visible sm:pb-0 lg:grid-cols-6">
        {([
          ["leads", "Leads", navLeads, "leads:view"], ["orders", "Orders", navOrders, "orders:view"],
          ["delivery", "Delivery", navTasks, "delivery:view"], ["deliverables", "Deliverables", navDeliverables, "delivery:view"],
          ["domains", "Domains", navDomains, "domains:view"], ["clients", "Clients", navClients, "clients:view"],
        ] as [string, string, number, Parameters<typeof can>[1]][])
          .filter(([, , , perm]) => can(admin.role, perm))
          .map(([id, labelText, count]) => (
          <a key={id} href={`/admin/crm?${new URLSearchParams({ tab: String(id), ...(q ? { q } : {}) })}`}
            aria-current={tab === id ? "page" : undefined}
            className={`panel flex min-h-10 max-sm:min-h-11 shrink-0 items-center gap-1.5 px-3 py-2 max-sm:px-2.5 whitespace-nowrap transition-colors hover:border-accent ${tab === id ? "border-accent ring-1 ring-accent" : ""}`}>
            <span className="text-body leading-none font-semibold tabular-nums">{count}</span>
            <span className="min-w-0 text-xs font-medium whitespace-nowrap text-ink-soft">{labelText} </span>
          </a>
        ))}
      </nav>
      
      </div>

      {tab === "leads" && (<section id="leads" className="panel mt-2 min-w-0 scroll-mt-44 p-2.5 max-sm:mt-1.5 max-sm:p-2 sm:scroll-mt-36">
        <h2 className="flex flex-wrap items-baseline gap-x-2 border-b border-line pb-1.5 text-body font-semibold tracking-tight max-sm:pb-1">Leads & enquiries <span className="text-note text-ink-soft tabular-nums sm:hidden">({leadTotal})</span><span className="hidden text-ink-soft tabular-nums sm:inline">({sectionLabel(leadTotal, shownClassRows)})</span></h2>
        <FilterRow label="Filter leads by status, work queue or date">
          <FilterChips bare param="ls" clear={["view"]}
            current={ls || (view === "new" ? "NEW" : view ? "__queue" : "")}
            params={params} anchor="leads" options={[
            ["", "All", totalOf(leadByStatus)],
            ["NEW", "New", countOf(leadByStatus, "NEW")],
            ["CONTACTED", "Contacted", countOf(leadByStatus, "CONTACTED")],
            ["QUALIFIED", "Qualified", countOf(leadByStatus, "QUALIFIED")],
            ["PROPOSAL", "Proposal", countOf(leadByStatus, "PROPOSAL")],
            ["CONVERTED", "Converted", countOf(leadByStatus, "CONVERTED")],
            ["LOST", "Lost", countOf(leadByStatus, "LOST")],
          ]} />
          <QueueChips view={view} params={params} />
          <RangeChips current={range} params={params} anchor="leads" />
        </FilterRow>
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
        <div className={selectedLead ? "xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:items-start xl:gap-3 [&_td:nth-child(4)]:xl:hidden [&_th:nth-child(4)]:xl:hidden" : undefined}>
        <div className="min-w-0">
          {/* Phone card: Interest badges backfill beside Select (row 1)
              instead of taking their own row above Message. */}
          <Table className={`${dense} lead-cards`}>
            <thead><tr><Th><span className="sr-only">Select</span></Th><Th>Lead</Th><Th>Interest</Th><Th>Message</Th><Th>Status / assign</Th></tr></thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id} className={`transition-colors hover:bg-surface-2 ${selectedLead?.id === l.id ? "bg-accent-soft/60" : ""}`}>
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
                        <Link href={`/admin/crm?${new URLSearchParams({ ...params, lead: l.id })}#leads`} aria-label={`Preview ${l.name} beside the list`}
                          className="ml-1.5 hidden rounded-full border border-line-strong px-2 py-0.5 text-micro font-semibold whitespace-nowrap text-ink-soft hover:border-accent hover:text-accent-deep xl:inline-flex">Preview</Link>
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
                      {l.interest && <span className="inline-flex items-center rounded-full bg-paper-deep px-2.5 py-1 text-xs font-semibold text-ink-soft">{interestLabel(l.interest)}</span>}
                      {(() => { const touch = eventsOf(l.id).filter((e) => e.action === "lead-update").at(-1)?.createdAt; const stale = leadStaleDays(l, new Date(), touch); return (<>
                        <ScorePill label="Lead score" score={leadScore(l, new Date(), touch)} />
                        {stale !== null && <span className="inline-flex items-center rounded-full bg-danger-soft px-2 py-0.5 text-micro font-bold text-danger">No follow-up · {stale}d</span>}
                      </>); })()}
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
                      <InlineStatusSelect name="status" defaultValue={l.status} ariaLabel="Lead status — saves on change"
                        className={`${sel} flex-1 basis-full max-sm:basis-[38%] sm:basis-32`}
                        options={[["NEW", "New"], ["CONTACTED", "Contacted"], ["QUALIFIED", "Qualified"], ["PROPOSAL", "Proposal sent"], ["LOST", "Lost"]]} />)}
                      <AutoSubmitField>
                        <AssigneeSelect staff={leadStaff} value={l.assignee} ariaLabel={`Assignee for ${l.name} — saves on change`}
                          className={`${sel} flex-1 basis-full max-sm:basis-[calc(62%-4px)] sm:basis-40`} />
                      </AutoSubmitField>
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
                          <button form={`lead-status-${l.id}`} className={`${btnGhost} min-h-11 whitespace-nowrap`}>Save follow-up &amp; notes</button>
                        </span>
                      </details>)}
                    {can(admin.role, "leads:delete") && <UndoDeleteLead id={l.id} name={l.name} />}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
        {selectedLead && (
          <aside aria-label={`Lead preview: ${selectedLead.name}`}
            className="sticky top-4 mt-3 hidden min-w-0 rounded-2xl border border-line bg-surface-2/50 p-3.5 xl:mt-0 xl:block">
            <div className="flex items-start gap-2.5">
              <span aria-hidden className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${avatarTone(selectedLead.name)}`}>{initialsOf(selectedLead.name)}</span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-body leading-tight font-semibold break-words">{selectedLead.name}</p>
                {selectedLead.business && <p className="text-note break-words text-ink-soft">{selectedLead.business}</p>}
              </div>
              <Link href={`/admin/crm?${new URLSearchParams(params)}#leads`} aria-label="Close preview"
                className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink-soft hover:border-accent hover:text-accent-deep">×</Link>
            </div>
            <p className="mt-2.5 flex flex-wrap gap-1.5">
              <Badge className={LEAD_PILL[selectedLead.status] ?? ""}>{selectedLead.status.charAt(0) + selectedLead.status.slice(1).toLowerCase()}</Badge>
              {selectedLead.interest && <span className="inline-flex items-center rounded-full bg-paper-deep px-2 py-0.5 text-micro font-semibold text-ink-soft">{interestLabel(selectedLead.interest)}</span>}
              <ScorePill label="Lead score" score={leadScore(selectedLead)} />
              {selectedLead.source && interestLabel(selectedLead.interest ?? "") !== selectedLead.source && (
                <span className="inline-flex items-center rounded-full bg-paper-deep px-2 py-0.5 text-micro font-semibold text-ink-soft">{selectedLead.source}</span>
              )}
            </p>
            <dl className="mt-3 space-y-1.5 text-note">
              <div><dt className="text-xs font-semibold tracking-wide text-ink-faint uppercase">Email</dt>
                <dd><a className="break-all text-accent-deep hover:underline" href={`mailto:${selectedLead.email}`}>{selectedLead.email}</a></dd></div>
              {selectedLead.phone && <div><dt className="text-xs font-semibold tracking-wide text-ink-faint uppercase">Phone</dt><dd className="tabular-nums">{selectedLead.phone}</dd></div>}
              <div><dt className="text-xs font-semibold tracking-wide text-ink-faint uppercase">Received</dt><dd>{fmtDate(selectedLead.createdAt)}</dd></div>
              <div><dt className="text-xs font-semibold tracking-wide text-ink-faint uppercase">Assignee</dt>
                <dd>{selectedLead.assignee ? assigneeLabel(selectedLead.assignee) : "Unassigned"}</dd></div>
              {selectedLead.followUpAt && <div><dt className="text-xs font-semibold tracking-wide text-ink-faint uppercase">Follow-up</dt>
                <dd className={selectedLead.followUpAt < new Date() && !["CONVERTED", "LOST"].includes(selectedLead.status) ? "font-semibold text-danger" : ""}>{fmtDate(selectedLead.followUpAt)}</dd></div>}
              {selectedLead.message && <div><dt className="text-xs font-semibold tracking-wide text-ink-faint uppercase">Message</dt>
                <dd className="break-words whitespace-pre-wrap text-ink-soft">{selectedLead.message}</dd></div>}
              {selectedLead.notes && <div><dt className="text-xs font-semibold tracking-wide text-ink-faint uppercase">Notes</dt>
                <dd className="break-words whitespace-pre-wrap text-ink-soft">{selectedLead.notes}</dd></div>}
            </dl>
            <div className="mt-3.5 flex flex-wrap gap-1.5 border-t border-line pt-3">
              {selectedLead.phone && <>
                <a href={`https://wa.me/${selectedLead.phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer"
                  className="inline-flex min-h-10 items-center rounded-full bg-success px-3 py-1 text-note font-semibold text-white hover:bg-success/90">WhatsApp</a>
                <a href={`tel:${selectedLead.phone}`}
                  className="inline-flex min-h-10 items-center rounded-full border border-line-strong bg-surface px-3 py-1 text-note font-semibold hover:border-accent hover:text-accent-deep">Call</a>
              </>}
              <Link href={`/admin/crm/leads/${selectedLead.id}`}
                className="inline-flex min-h-10 items-center rounded-full bg-accent px-3 py-1 text-note font-semibold text-white hover:bg-accent-deep">Open full profile</Link>
            </div>
          </aside>
        )}
        </div>
        </>) : <EmptyState text={q || ls || view || range ? "No leads match this filter." : "No leads yet. Share the enquiry page so new leads land here."}
          actions={[...(q || ls || view || range || cls ? [["/admin/crm?tab=leads#leads", "Clear filters"] as [string, string]] : []), ["/contact", "Open enquiry page to share"]]} />}
        <Pager param="lp" page={lp} total={leadDisplayTotal} params={params} anchor="leads"
          unit="records" />
      </section>)}

      {tab === "orders" && (<section id="orders" className="panel mt-3 min-w-0 scroll-mt-44 sm:scroll-mt-36 p-3 sm:p-4">
        <h2 className="flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-body font-semibold tracking-tight">Orders & invoices <span className="text-ink-soft tabular-nums">({sectionLabel(orderTotal, shownClassRows)})</span></h2>
        <FilterRow label="Filter orders by status or date">
          <FilterChips bare param="os" current={os} params={params} anchor="orders" options={[
            ["", "All", totalOf(orderByStatus)],
            ["PENDING_PAYMENT", "Pending payment", countOf(orderByStatus, "PENDING_PAYMENT")],
            ["PAID", "Paid", countOf(orderByStatus, "PAID")],
            ["CANCELLED", "Cancelled", countOf(orderByStatus, "CANCELLED")],
            ["REFUNDED", "Refunded", countOf(orderByStatus, "REFUNDED")],
          ]} />
          <RangeChips current={range} params={params} anchor="orders" />
        </FilterRow>
        {orders.length ? (
          <Table className={dense}>
            <thead><tr><Th>Client</Th><Th>Item</Th><Th className="text-right">Amount</Th><Th>Status</Th><Th>Invoice</Th><Th>Actions</Th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="transition-colors hover:bg-surface-2">
                  <Td><Link href={`/admin/clients/${o.user.id}`} className="font-semibold text-accent-deep hover:underline">{o.user.name}</Link><span className="block break-all text-xs text-ink-soft">{o.user.email} · {fmtDate(o.createdAt)}</span></Td>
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
        ) : <EmptyState text={q || os || range ? "No orders match this filter." : "No orders yet. Orders appear here when a client buys a plan."}
          actions={[...(q || os || range ? [["/admin/crm?tab=orders#orders", "Clear filters"] as [string, string]] : []), ["/plans", "View plans to share"], ["/admin/crm?tab=leads#leads", "View leads"]]} />}
        <Pager param="op" page={op} total={orderTotal} params={params} anchor="orders" />
      </section>)}

      {tab === "delivery" && (<section id="delivery" className="panel mt-3 min-w-0 scroll-mt-44 sm:scroll-mt-36 p-3 sm:p-4">
        <h2 className="flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-body font-semibold tracking-tight">Service delivery queue <Link href="/admin/delivery" className="text-note font-semibold text-accent-deep hover:underline">Open Delivery board →</Link> <span className="text-ink-soft tabular-nums">({sectionLabel(taskTotal, shownClassRows)})</span></h2>
        <FilterChips param="ts" current={ts} params={params} anchor="delivery" options={[
          ["", "All", totalOf(taskByStatus)],
          ["SETUP", "Setting up", countOf(taskByStatus, "SETUP")],
          ["IN_PROGRESS", "In progress", countOf(taskByStatus, "IN_PROGRESS")],
          ["WAITING_CLIENT", "Waiting for client", countOf(taskByStatus, "WAITING_CLIENT")],
          ["LIVE", "Live", countOf(taskByStatus, "LIVE")],
        ]} />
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
                      <InlineStatusSelect name="status" defaultValue={t.status} ariaLabel="Delivery status — saves on change" className={sel}
                        options={[["SETUP", "Setting up"], ["IN_PROGRESS", "In progress"], ["WAITING_CLIENT", "Waiting for client"], ["LIVE", "Live"]]} />
                      <AutoSubmitField>
                        <AssigneeSelect staff={deliveryStaff} value={t.assignee} ariaLabel={`Assignee for ${t.user.name} — saves on change`}
                          className={`${sel} max-w-full w-44`} />
                      </AutoSubmitField>
                      <AutoSubmitField>
                        <select name="deliveryMode" defaultValue={t.deliveryMode} className={sel} aria-label="Who delivers this service — saves on change">
                          <option value="TEAM">Our team delivers</option><option value="OWNER">Owner delivers</option>
                          <option value="PARTNER">Partner delivers</option><option value="SELF_SERVE">Client self-serve</option>
                        </select>
                      </AutoSubmitField>
                      <input name="note" defaultValue={t.note} className={`${inputCls} max-w-full w-64 py-1.5 text-note`} aria-label="Note the client sees" />
                      <button className={`${btnGhost} min-h-11 whitespace-nowrap`}>Save note</button>
                    </form>
                    ) : (
                      <span className="text-note text-ink-soft">{label(TASK_LABEL, t.status)}{t.assignee ? ` · ${assigneeLabel(t.assignee)}` : " · Unassigned"} · view only{t.note ? ` · ${t.note}` : ""}</span>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <EmptyState text={ts || q ? "No service tasks match this filter." : "No service tasks yet. Tasks appear here when a client buys a plan."}
          actions={[...(ts || q ? [["/admin/crm?tab=delivery#delivery", "Clear filters"] as [string, string]] : []), ["/admin/delivery", "Open Delivery board"], ["/admin/crm?tab=orders#orders", "View orders"]]} />}
        <Pager param="tp" page={tp} total={taskTotal} params={params} anchor="delivery" />
      </section>)}

      {tab === "deliverables" && (<section id="deliverables" className="panel mt-3 min-w-0 scroll-mt-44 sm:scroll-mt-36 p-3 sm:p-4">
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
                      <AutoSubmitField><select name="status" defaultValue={d.status} className={sel} aria-label="Deliverable status — saves on change">
                        {d.status === "APPROVED" && <option value="APPROVED">Approved by client</option>}
                        {d.status === "CHANGES_REQUESTED" && <option value="CHANGES_REQUESTED">Changes requested</option>}
                        {d.status === "DELIVERED" && <option value="DELIVERED">Delivered</option>}
                        {d.status !== "APPROVED" && d.status !== "DELIVERED" && <>
                        {d.status !== "CHANGES_REQUESTED" && <option value="QUEUED">In queue</option>}<option value="IN_PROGRESS">{d.status === "CHANGES_REQUESTED" ? "Rework" : "In progress"}</option>
                        <option value="WAITING_APPROVAL">{d.status === "CHANGES_REQUESTED" ? "Resend for approval" : "Send for approval"}</option></>}
                        {d.status === "APPROVED" && <option value="DELIVERED">Mark delivered</option>}
                      </select></AutoSubmitField></>) : <Badge>{label(DELIVERABLE_LABEL, d.status)}</Badge>}
                    </form>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <EmptyState text={q ? "No deliverables match that search." : "No deliverables yet. Add the first one above so a client can approve it."}
          actions={[...(q ? [["/admin/crm?tab=deliverables#deliverables", "Clear search"] as [string, string]] : []), ["/admin/delivery", "Open Delivery board"]]} />}
        <Pager param="delp" page={delp} total={deliverableTotal} params={params} anchor="deliverables" />
      </section>)}

      {tab === "domains" && (<section id="domains" className="panel mt-3 min-w-0 scroll-mt-44 sm:scroll-mt-36 p-3 sm:p-4">
        <h2 className="flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-body font-semibold tracking-tight">Domains <span className="text-ink-soft tabular-nums">({sectionLabel(domainTotal, shownClassRows)})</span></h2>
        {domains.length ? (
          <ul className="divide-y divide-line">
            {domains.map((d) => (
              <li key={d.id} className="py-1.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                  <span className="min-w-0 font-mono text-note font-medium break-all">{d.host}</span>
                  <Badge tone={d.status === "ACTIVE" ? "active" : "pending"}>{label(DOMAIN_LABEL, d.status)}</Badge>
                  <Link href={`/admin/clients/${d.user.id}`} className="text-note font-semibold text-accent-deep hover:underline">{d.user.name}</Link>
                  <span className="ml-auto text-xs whitespace-nowrap text-ink-soft tabular-nums">Added {fmtDate(d.createdAt)}</span>
                </div>
                <details className="group">
                  <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-0.5 text-xs font-medium text-accent-deep [&::-webkit-details-marker]:hidden">
                    Details
                    <ChevronDown size={13} aria-hidden className="transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="pb-1 text-xs break-all text-ink-soft">
                    {d.user.email}
                    {" · "}{d.kind === "SUBDOMAIN" ? "Subdomain" : d.kind === "BUY" ? "Purchased domain" : "Client's own domain"}
                    {d.provider ? ` · ${d.provider}` : ""}
                    {d.checkNote ? ` · ${d.checkNote}` : ""}
                    {d.lastCheckedAt ? ` · Last checked ${fmtDate(d.lastCheckedAt)}` : ""}
                    {" · Expiry not tracked yet"}
                  </p>
                  {can(admin.role, "domains:edit") ? (
                  <div className="flex flex-wrap gap-1 pb-1">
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
                  </div>) : <p className="pb-1 text-xs text-ink-faint">View only</p>}
                </details>
              </li>
            ))}
          </ul>
        ) : <EmptyState text={q ? "No domains match that search." : "No domains yet."}
          actions={[...(q ? [["/admin/crm?tab=domains#domains", "Clear search"] as [string, string]] : []), ["/admin/crm?tab=clients#clients", "View clients"]]} />}
        <Pager param="dp" page={dp} total={domainTotal} params={params} anchor="domains" />
      </section>)}

      {tab === "clients" && (<section id="clients" className="panel mt-3 min-w-0 scroll-mt-44 sm:scroll-mt-36 p-3 sm:p-4">
        <h2 className="flex flex-wrap items-baseline gap-2 border-b border-line pb-1.5 text-body font-semibold tracking-tight">Clients <Link href="/admin/clients" className="text-note font-semibold text-accent-deep hover:underline">Open Clients page →</Link> <span className="text-ink-soft tabular-nums">({sectionLabel(clientTotal, shownClassRows)})</span></h2>
        {clients.length ? (
          <div className="mt-1.5 min-w-0 max-w-full text-note leading-snug [&_td]:py-1 [&_th]:py-1">
            <ClientsTable rows={clients.map((c) => ({ id: c.id, name: c.name + (c.disabled ? " (disabled)" : ""), email: c.email + (c.phone ? ` · ${c.phone}` : ""), services: c.subscriptions.filter((x) => isActive(x)).map((x) => x.currentPeriodEnd <= new Date() ? `${x.plan.name} (grace, renew soon)` : x.plan.name).join(", ") || "—", orders: c._count.orders, sites: c._count.sites, joined: fmtDate(c.createdAt) }))} />
          </div>
        ) : <EmptyState text={q ? "No clients match that search." : "No clients yet. Convert a lead to get the first client."}
          actions={[...(q ? [["/admin/crm?tab=clients#clients", "Clear search"] as [string, string]] : []), ["/admin/crm?tab=leads#leads", "View leads"], ["/contact", "Open enquiry page to share"]]} />}
        <Pager param="cp" page={cp} total={clientTotal} params={params} anchor="clients" />
      </section>)}
    </div>
  );
}

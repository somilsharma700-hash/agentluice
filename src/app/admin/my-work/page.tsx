import Link from "next/link";
import { ArrowRight, CircleCheckBig } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { label, ORDER_LABEL, TASK_LABEL, DELIVERABLE_LABEL, fmtDate } from "@/lib/status";
import { Badge, Notice, buttonVariants } from "@/components/ui";
import { AssigneeSelect, loadAssignableStaff, type AssignableStaff } from "@/components/assignee-select";
import {
  assignLeadAction, assignTaskAction, assignDeliverableAction, assignTicketAction,
} from "./actions";
import {
  classifyLead, classifyOrder, classifyEmail, assigneeLabel, interestLabel, serviceLabel,
} from "@/lib/revenue";

export const metadata = { title: "My work — AgentLuice Admin" };
export const dynamic = "force-dynamic";

/* C-01 "My work": one home for a staff member's assigned work.
   Assignment is stored as a staff email string ("" = unassigned, legacy
   "Team" on demo rows) on Lead / ServiceTask / ServiceDeliverable /
   SupportTicket; orders have no assignee, so the orders section is
   honestly "pending orders you created" (Order.createdBy, manual
   orders only). RBAC deny-by-default: a section renders only with its
   module view permission, and rows are filtered to the signed-in
   member's own email. OWNER/ADMIN (full matrix) may switch to
   ?scope=all to see everyone's open work including unassigned, clearly
   labelled; the parameter is ignored for every other role. Demo/test
   rows assigned to you stay visible but carry their Demo/Test badge —
   this is a work list, not a headline count, so nothing is hidden. */

const CAP = 50;

const LEAD_NEXT: Record<string, string> = {
  NEW: "Make first contact",
  CONTACTED: "Follow up and qualify",
  QUALIFIED: "Send the proposal",
  PROPOSAL: "Chase the decision",
};
const TASK_NEXT: Record<string, string> = {
  SETUP: "Start the setup",
  IN_PROGRESS: "Finish and take it live",
  WAITING_CLIENT: "Waiting on the client — nudge if stale",
};
const DELIVERABLE_NEXT: Record<string, string> = {
  QUEUED: "Start this deliverable",
  IN_PROGRESS: "Finish and send for approval",
  WAITING_APPROVAL: "Waiting for client approval",
  CHANGES_REQUESTED: "Make the requested changes",
};
const TICKET_NEXT: Record<string, string> = {
  OPEN: "Reply to the client",
  REPLIED: "Waiting for the client's reply",
};

function DuePill({ due, now, verb }: { due: Date | null; now: Date; verb: string }) {
  if (!due) return <span className="text-xs text-ink-faint">No {verb} date set</span>;
  const overdue = due.getTime() < now.getTime();
  const today = fmtDate(due) === fmtDate(now);
  if (overdue && !today)
    return <Badge tone="danger">{verb === "follow-up" ? "Follow-up overdue" : "Overdue"} · {fmtDate(due)}</Badge>;
  if (today) return <Badge tone="warn">{verb === "follow-up" ? "Follow up today" : "Due today"} · {fmtDate(due)}</Badge>;
  return <span className="text-xs text-ink-soft tabular-nums">{verb === "follow-up" ? "Follow up" : "Due"} {fmtDate(due)}</span>;
}

function Section({ id, title, count, capped, href, hrefLabel, empty, children }: {
  id: string; title: string; count: number; capped: boolean;
  href: string; hrefLabel: string; empty: string; children: React.ReactNode;
}) {
  return (
    <section id={id} aria-label={title} className="panel scroll-mt-24 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 border-b border-line px-3.5 py-2.5">
        <h2 className="text-body font-semibold tracking-tight">
          {title} <span className="text-xs font-medium text-ink-soft tabular-nums">({count}{capped ? `+, showing first ${CAP}` : ""} open)</span>
        </h2>
        <Link href={href} className="inline-flex min-h-11 items-center gap-1 text-note font-semibold text-accent-deep hover:underline sm:min-h-0">
          {hrefLabel} <ArrowRight size={14} aria-hidden />
        </Link>
      </div>
      {count === 0
        ? <p className="px-3.5 py-3 text-note text-ink-soft">{empty}</p>
        : <ul className="divide-y divide-line">{children}</ul>}
    </section>
  );
}

function Row({ href, title, meta, badges, next, right, assign }: {
  href: string; title: string; meta: string;
  badges: React.ReactNode; next: string; right: React.ReactNode;
  /** Everyone-only assign form, rendered under the row link. */
  assign?: React.ReactNode;
}) {
  return (
    <li>
      <Link href={href} className="flex min-h-11 flex-wrap items-center gap-x-2.5 gap-y-1 px-3.5 py-2 transition-colors hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none">
        <span className="min-w-0 flex-1 basis-52">
          <span className="block text-note font-semibold break-words text-accent-deep">{title}</span>
          <span className="block text-xs break-words text-ink-soft [overflow-wrap:anywhere]">{meta}</span>
        </span>
        <span className="flex flex-wrap items-center gap-1.5">{badges}</span>
        <span className="w-full text-xs text-ink-soft sm:w-auto sm:text-right">
          <span className="font-medium text-ink">{next}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-1.5 sm:justify-end">{right}</span>
        </span>
      </Link>
      {assign}
    </li>
  );
}

export default async function MyWorkPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const now = new Date();
  const isOwnerTier = admin.role === "OWNER" || admin.role === "ADMIN";
  const scopeAll = isOwnerTier && sp.scope === "all";
  // Own-work filter: assignee stores the staff email (dropdown value).
  // Match the session email and its lowercase form; legacy free-text
  // values ("Team") belong to nobody and appear only in scope=all.
  const mine = [...new Set([admin.email, admin.email.toLowerCase()])];
  const assigneeWhere = scopeAll ? {} : { assignee: { in: mine } };

  // Everyone filters (M5): type (via the summary tiles) + hide
  // demo/test. Parsed only when scopeAll, so a staff member adding
  // these params still sees exactly their own unfiltered list.
  const kindFilter = scopeAll && ["leads", "delivery", "support", "orders"].includes(sp.kind ?? "")
    ? sp.kind : "";
  const hideDemo = scopeAll && sp.demo === "hide";
  const canLeads = can(admin.role, "leads:view");
  const canDelivery = can(admin.role, "delivery:view");
  const canSupport = can(admin.role, "support:view");
  const canOrders = can(admin.role, "orders:view");

  const [leadStaff, deliveryStaff, supportStaff] = scopeAll
    ? await Promise.all([
        loadAssignableStaff("leads:edit"),
        loadAssignableStaff("delivery:edit"),
        loadAssignableStaff("support:edit"),
      ])
    : [[], [], []] as AssignableStaff[][];
  const [leadRows, taskRows, deliverableRows, ticketRows, orderRows] = await Promise.all([
    canLeads
      ? db.lead.findMany({
          where: { ...assigneeWhere, status: { notIn: ["CONVERTED", "LOST"] } },
          orderBy: { createdAt: "desc" }, take: CAP + 1,
          select: { id: true, name: true, business: true, email: true, interest: true, status: true, assignee: true, followUpAt: true, idemKey: true },
        })
      : Promise.resolve([]),
    canDelivery
      ? db.serviceTask.findMany({
          where: { ...assigneeWhere, status: { not: "LIVE" } },
          orderBy: { updatedAt: "desc" }, take: CAP + 1,
          select: { id: true, service: true, status: true, assignee: true, dueAt: true, user: { select: { id: true, name: true, email: true } } },
        })
      : Promise.resolve([]),
    canDelivery
      ? db.serviceDeliverable.findMany({
          where: { ...assigneeWhere, status: { in: ["QUEUED", "IN_PROGRESS", "WAITING_APPROVAL", "CHANGES_REQUESTED"] } },
          orderBy: { updatedAt: "desc" }, take: CAP + 1,
          select: { id: true, title: true, service: true, status: true, assignee: true, dueAt: true, user: { select: { id: true, name: true, email: true } } },
        })
      : Promise.resolve([]),
    canSupport
      ? db.supportTicket.findMany({
          where: { ...assigneeWhere, status: { not: "RESOLVED" } },
          orderBy: { updatedAt: "desc" }, take: CAP + 1,
          select: { id: true, subject: true, status: true, priority: true, assignee: true, idemKey: true, user: { select: { name: true, email: true } } },
        })
      : Promise.resolve([]),
    canOrders
      ? db.order.findMany({
          where: scopeAll
            ? { status: "PENDING_PAYMENT", createdBy: { not: "" } }
            : { status: "PENDING_PAYMENT", createdBy: { in: mine } },
          orderBy: { createdAt: "desc" }, take: CAP + 1,
          select: { id: true, itemName: true, amountPaise: true, status: true, createdBy: true, testMode: true, paymentRef: true, idemKey: true, createdAt: true, user: { select: { id: true, name: true, email: true } } },
        })
      : Promise.resolve([]),
  ]);

  // Due work first: overdue/earliest follow-up or due date, undated last.
  const byDue = <T,>(rows: T[], due: (r: T) => Date | null) =>
    [...rows].sort((a, b) => (due(a)?.getTime() ?? Infinity) - (due(b)?.getTime() ?? Infinity));
  const leads = byDue(leadRows.slice(0, CAP), (l) => l.followUpAt);
  const tasks = byDue(taskRows.slice(0, CAP), (t) => t.dueAt);
  const deliverables = byDue(deliverableRows.slice(0, CAP), (d) => d.dueAt);
  const tickets = ticketRows.slice(0, CAP);
  const orders = orderRows.slice(0, CAP);

  // Summary tiles anchor to the type sections in Mine. In Everyone
  // they are the type filter (M5): counts reflect the demo toggle,
  // clicking the active tile clears the type filter. Tile counts,
  // group counts and visible rows all derive from the same item
  // list below, so they cannot disagree after filter or assign.
  type WorkKind = "leads" | "delivery" | "support" | "orders";
  /* One item list feeds both views: Mine groups by type (sections
     below), Everyone groups by person so an owner sees each person's
     load and the unassigned pile at a glance. The assignee badge is
     gone from rows — in Everyone the group header carries the person,
     in Mine every row is already yours (badge soup, M3 critic). */
  type WorkItem = {
    key: string; kind: WorkKind; person: string; href: string;
    title: string; meta: string; badges: React.ReactNode;
    next: string; right: React.ReactNode;
    cls: "real" | "demo" | "test";
    /** Everyone assign control data; null for orders (no assignee). */
    assign: {
      id: string; assignee: string; staff: AssignableStaff[];
      action: (fd: FormData) => Promise<void>;
    } | null;
  };
  const classBadge = (cls: string) =>
    cls === "demo" ? <Badge tone="pending">Demo</Badge>
    : cls === "test" ? <Badge tone="pending">Test/QA</Badge> : null;
  const items: WorkItem[] = [
    ...leads.map((l): WorkItem => { const cls = classifyLead(l); return {
      key: `lead-${l.id}`, kind: "leads", person: l.assignee, cls,
      assign: { id: l.id, assignee: l.assignee, staff: leadStaff, action: assignLeadAction },
      href: `/admin/crm/leads/${l.id}`,
      title: l.business ? `${l.name} · ${l.business}` : l.name,
      meta: `${interestLabel(l.interest)} · ${l.email}`,
      badges: <>
        <Badge tone={l.status === "NEW" ? "warn" : "info"}>{l.status.charAt(0) + l.status.slice(1).toLowerCase()}</Badge>
        {classBadge(cls)}
      </>,
      next: LEAD_NEXT[l.status] ?? "Work this lead",
      right: <DuePill due={l.followUpAt} now={now} verb="follow-up" />,
    }; }),
    ...tasks.map((t): WorkItem => { const cls = classifyEmail(t.user.email); return {
      key: `task-${t.id}`, kind: "delivery", person: t.assignee, cls,
      assign: { id: t.id, assignee: t.assignee, staff: deliveryStaff, action: assignTaskAction },
      href: `/admin/clients/${t.user.id}`,
      title: `${serviceLabel(t.service)} — ${t.user.name}`,
      meta: `Service task · ${t.user.email}`,
      badges: <>
        <Badge tone={t.status === "WAITING_CLIENT" ? "warn" : "info"}>{t.status === "WAITING_CLIENT" ? "Waiting for client" : label(TASK_LABEL, t.status)}</Badge>
        {classBadge(cls)}
      </>,
      next: TASK_NEXT[t.status] ?? "Work this task",
      right: <DuePill due={t.dueAt} now={now} verb="due" />,
    }; }),
    ...deliverables.map((d): WorkItem => { const cls = classifyEmail(d.user.email); return {
      key: `del-${d.id}`, kind: "delivery", person: d.assignee, cls,
      assign: { id: d.id, assignee: d.assignee, staff: deliveryStaff, action: assignDeliverableAction },
      href: `/admin/clients/${d.user.id}`,
      title: d.title,
      meta: `${serviceLabel(d.service)} deliverable · ${d.user.name} · ${d.user.email}`,
      badges: <>
        <Badge tone={d.status === "CHANGES_REQUESTED" ? "warn" : d.status === "WAITING_APPROVAL" ? "pending" : "info"}>
          {d.status === "WAITING_APPROVAL" ? "Waiting for client approval" : label(DELIVERABLE_LABEL, d.status)}
        </Badge>
        {classBadge(cls)}
      </>,
      next: DELIVERABLE_NEXT[d.status] ?? "Work this deliverable",
      right: <DuePill due={d.dueAt} now={now} verb="due" />,
    }; }),
    ...tickets.map((t): WorkItem => {
      const cls = (t.idemKey ?? "").startsWith("demo-seed-") || classifyEmail(t.user.email) === "demo"
        ? "demo" as const : classifyEmail(t.user.email);
      return {
      key: `ticket-${t.id}`, kind: "support", person: t.assignee, cls,
      assign: { id: t.id, assignee: t.assignee, staff: supportStaff, action: assignTicketAction },
      href: "/admin/support",
      title: t.subject,
      meta: `${t.user.name} · ${t.user.email}`,
      badges: <>
        <Badge tone={t.status === "OPEN" ? "warn" : "info"}>{t.status === "OPEN" ? "Open" : "Replied"}</Badge>
        {t.priority === "HIGH" && <Badge tone="danger">High priority</Badge>}
        {classBadge(cls)}
      </>,
      next: TICKET_NEXT[t.status] ?? "Work this ticket",
      right: <span className="text-xs text-ink-faint">No due date on tickets</span>,
    }; }),
    ...orders.map((o): WorkItem => { const cls = classifyOrder(o); return {
      key: `order-${o.id}`, kind: "orders", person: o.createdBy, cls, assign: null,
      href: `/admin/clients/${o.user.id}`,
      title: `${o.itemName} — ${o.user.name}`,
      meta: `${rupees(o.amountPaise)} · created ${fmtDate(o.createdAt)} · ${o.user.email}`,
      badges: <>
        <Badge tone="pending">{label(ORDER_LABEL, o.status)}</Badge>
        {classBadge(cls)}
      </>,
      next: "Confirm payment with the client",
      right: <span className="text-xs text-ink-faint">No due date on orders</span>,
    }; }),
  ];
  const demoTestCount = items.filter((i) => i.cls !== "real").length;
  const afterDemo = hideDemo ? items.filter((i) => i.cls === "real") : items;
  const visibleItems = kindFilter ? afterDemo.filter((i) => i.kind === kindFilter) : afterDemo;
  const filterActive = scopeAll && (!!kindFilter || hideDemo);
  const everyoneHref = (kind: string, demo: boolean) => {
    const params = new URLSearchParams({ scope: "all" });
    if (kind) params.set("kind", kind);
    if (demo) params.set("demo", "hide");
    return `/admin/my-work?${params}`;
  };
  const summary: [string, number, string, boolean][] = scopeAll
    ? ([
        ...(canLeads ? [["Leads", "leads"] as const] : []),
        ...(canDelivery ? [["Delivery", "delivery"] as const] : []),
        ...(canSupport ? [["Support", "support"] as const] : []),
        ...(canOrders ? [["Pending orders", "orders"] as const] : []),
      ] as [string, WorkKind][]).map(([name, kind]) => [
        name,
        afterDemo.filter((i) => i.kind === kind).length,
        everyoneHref(kindFilter === kind ? "" : kind, hideDemo),
        kindFilter === kind,
      ] as [string, number, string, boolean])
    : [
        ...(canLeads ? [["Leads", leads.length, "#my-leads", false] as [string, number, string, boolean]] : []),
        ...(canDelivery ? [["Delivery", tasks.length + deliverables.length, "#my-delivery", false] as [string, number, string, boolean]] : []),
        ...(canSupport ? [["Support", tickets.length, "#my-support", false] as [string, number, string, boolean]] : []),
        ...(canOrders ? [["Pending orders", orders.length, "#my-orders", false] as [string, number, string, boolean]] : []),
      ];
  const total = items.length;
  const KIND_LABEL: Record<WorkKind, string> = {
    leads: "Lead", delivery: "Delivery", support: "Support", orders: "Order",
  };
  const renderItem = (it: WorkItem) => (
    <Row key={it.key} href={it.href} title={it.title}
      meta={scopeAll && it.kind !== "delivery" ? `${KIND_LABEL[it.kind]} · ${it.meta}` : it.meta}
      badges={it.badges} next={it.next} right={it.right}
      assign={scopeAll && it.assign ? (
        <form action={it.assign.action}
          className="flex items-center gap-1.5 border-t border-line/60 bg-surface-2/40 px-3.5 py-1.5">
          <input type="hidden" name="id" value={it.assign.id} />
          <input type="hidden" name="kind" value={kindFilter} />
          <input type="hidden" name="demo" value={hideDemo ? "hide" : ""} />
          <AssigneeSelect staff={it.assign.staff} value={it.assign.assignee}
            ariaLabel={`Assign ${KIND_LABEL[it.kind].toLowerCase()}: ${it.title}`}
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-line-strong bg-surface px-2 py-1 text-note font-medium sm:min-h-10" />
          <button className="inline-flex min-h-11 shrink-0 items-center rounded-lg border border-line-strong bg-surface px-3 py-1 text-note font-semibold hover:border-accent hover:text-accent-deep sm:min-h-10">
            Assign
          </button>
        </form>
      ) : undefined} />
  );
  // Person groups for Everyone: "" and legacy "Team" are nobody's work
  // and land in one clearly labelled Unassigned group, always last.
  const personKey = (raw: string) => {
    const v = raw.trim();
    return !v || v.toLowerCase() === "team" ? "" : v.toLowerCase();
  };
  const groupMap = new Map<string, WorkItem[]>();
  for (const it of visibleItems) {
    const k = personKey(it.person);
    groupMap.set(k, [...(groupMap.get(k) ?? []), it]);
  }
  const groups = [...groupMap.entries()]
    .map(([key, rows]) => ({
      key, rows,
      label: key ? assigneeLabel(rows[0].person) : "Unassigned",
      email: key && rows[0].person.includes("@") ? rows[0].person.trim() : "",
      legacyTeam: !key && rows.some((r) => r.person.trim().toLowerCase() === "team"),
    }))
    .sort((a, b) =>
      (a.key === "" ? 1 : 0) - (b.key === "" ? 1 : 0)
      || b.rows.length - a.rows.length
      || a.label.localeCompare(b.label));
  const breakdown = (rows: WorkItem[]) =>
    (Object.keys(KIND_LABEL) as WorkKind[])
      .map((k) => [k, rows.filter((r) => r.kind === k).length] as const)
      .filter(([, n]) => n > 0)
      .map(([k, n]) => `${n} ${k === "leads" ? "lead" : k === "orders" ? "order" : k}${n === 1 || k === "delivery" || k === "support" ? "" : "s"}`)
      .join(" · ");
  const cappedAny = leadRows.length > CAP || taskRows.length > CAP
    || deliverableRows.length > CAP || ticketRows.length > CAP || orderRows.length > CAP;

  return (
    <div className="rise min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 pb-1">
        <div className="min-w-0">
          <h1 className="display-md">My work</h1>
          <p className="mt-0.5 text-note text-ink-soft">
            {scopeAll
              ? filterActive
                ? "Everyone's open work, grouped by person — filtered below. Owner/Admin view."
                : groups.length === 1 && !groups[0].key
                ? "Everyone's open work — all of it is unassigned right now. Owner/Admin view."
                : groups.some((g) => !g.key) && groups.length > 1
                  ? "Everyone's open work, grouped by person — unassigned last. Owner/Admin view."
                  : "Everyone's open work, grouped by person. Owner/Admin view."
              : `Open work assigned to you${admin.name ? `, ${admin.name.split(" ")[0]}` : ""}. Due and overdue items come first.`}
          </p>
        </div>
        {isOwnerTier && (
          <div className="flex rounded-full border border-line-strong bg-surface p-0.5" role="group" aria-label="Whose work to show">
            <Link href="/admin/my-work" aria-current={!scopeAll ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full px-3.5 text-note font-semibold sm:min-h-9 ${!scopeAll ? "bg-accent text-white" : "text-ink-soft hover:text-accent-deep"}`}>
              Mine
            </Link>
            <Link href="/admin/my-work?scope=all" aria-current={scopeAll ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full px-3.5 text-note font-semibold sm:min-h-9 ${scopeAll ? "bg-accent text-white" : "text-ink-soft hover:text-accent-deep"}`}>
              Everyone
            </Link>
          </div>
        )}
      </div>

      {sp.error && <div className="mt-2"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-2"><Notice>{sp.notice}</Notice></div>}

      {summary.length > 0 && (
        <ul className={`mt-2 grid grid-cols-2 gap-1.5 sm:gap-2 ${summary.length >= 4 ? "sm:grid-cols-4" : summary.length === 3 ? "sm:grid-cols-3" : ""}`} aria-label="Open work by type">
          {summary.map(([name, n, href, active]) => (
            <li key={name} className="contents">
              {/* Phone: count + label on one compact line (0-count tiles
                  were tall/void-heavy stacked); sm+ keeps the KPI tile.
                  In Everyone the tile is the type filter; the active
                  tile is ringed and clicking it clears the filter. */}
              <a href={href} aria-current={active ? "page" : undefined}
                title={scopeAll ? (active ? `Showing ${name.toLowerCase()} only — tap to show all types` : `Show ${name.toLowerCase()} only`) : undefined}
                className={`admin-kpi flex min-h-11 items-center gap-2 px-2.5 py-2 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none sm:block sm:px-3 sm:py-2.5 ${active ? "border-accent ring-1 ring-accent" : ""}`}>
                <span className="block text-xl leading-none font-semibold tracking-tight tabular-nums sm:text-display-sm">{n}</span>
                <span className="block text-micro leading-tight font-semibold tracking-[.05em] text-ink-soft uppercase sm:mt-1">{name} open</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {scopeAll && total > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-note">
          <a href={everyoneHref(kindFilter, !hideDemo)} aria-current={hideDemo ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border px-3 py-1 font-semibold sm:min-h-9 ${hideDemo ? "border-accent bg-accent text-white" : "border-line-strong bg-surface hover:border-accent hover:text-accent-deep"}`}>
            {hideDemo ? "Demo/test hidden" : `Hide demo/test (${demoTestCount})`}
          </a>
          {filterActive && (<>
            <span className="text-ink-soft tabular-nums">
              Showing {visibleItems.length} of {total} open items
              {kindFilter ? ` · ${kindFilter === "orders" ? "pending orders" : kindFilter} only` : ""}
              {hideDemo ? " · real only" : ""}
            </span>
            <a href="/admin/my-work?scope=all" className="inline-flex min-h-11 items-center font-semibold text-accent-deep hover:underline sm:min-h-9">
              Clear filter
            </a>
          </>)}
        </div>
      )}

      {total === 0 ? (
        <div className="panel mt-2 px-4 py-8 text-center">
          <CircleCheckBig size={28} aria-hidden className="mx-auto text-success" />
          <h2 className="mt-2 text-body font-semibold tracking-tight">
            {scopeAll ? "No open assigned work" : "Nothing assigned to you right now"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-note leading-relaxed text-ink-soft">
            {scopeAll
              ? "No open leads, delivery items, tickets or staff-created pending orders — assigned or unassigned."
              : "When a lead, delivery task or support ticket is assigned to you, it will appear here with its status and due date."}
          </p>
          <p className="mt-3 flex flex-wrap justify-center gap-2">
            {canLeads && <Link href="/admin/crm?view=unassigned#leads" className={buttonVariants({ variant: "outline", size: "sm" })}>Pick up an unassigned lead</Link>}
            <Link href="/admin" className={buttonVariants({ variant: "outline", size: "sm" })}>Back to Overview</Link>
          </p>
        </div>
      ) : scopeAll && visibleItems.length === 0 ? (
        <div className="panel mt-2 px-4 py-8 text-center">
          <h2 className="text-body font-semibold tracking-tight">No items match this filter</h2>
          <p className="mx-auto mt-1 max-w-md text-note leading-relaxed text-ink-soft">
            {total} open item{total === 1 ? " is" : "s are"} hidden by the current
            {kindFilter ? " type" : ""}{kindFilter && hideDemo ? " and" : ""}{hideDemo ? " demo/test" : ""} filter.
          </p>
          <p className="mt-3">
            <a href="/admin/my-work?scope=all" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Show all open work
            </a>
          </p>
        </div>
      ) : (
        scopeAll ? (
        <div className={`mt-2 grid items-start gap-2 ${groups.length > 1 ? "xl:grid-cols-2" : ""}`}>
          {groups.map((g) => (
            <section key={g.key || "unassigned"} aria-label={`${g.label}: ${g.rows.length} open`}
              className={`panel scroll-mt-24 overflow-hidden ${!g.key && groups.length > 1 ? "xl:col-span-2" : ""}`}>
              <div className={`flex flex-wrap items-start justify-between gap-x-3 gap-y-0.5 border-b border-line px-3.5 py-2.5 ${g.key ? "" : "bg-warn-soft/60"}`}>
                <div className="min-w-0">
                  <h2 className="flex flex-wrap items-center gap-1.5 text-body font-semibold tracking-tight break-words">
                    {g.label}
                    {!g.key && <Badge tone="warn">Needs an owner</Badge>}
                  </h2>
                  {g.email && <p className="text-xs break-all text-ink-soft">{g.email}</p>}
                  <p className="text-xs text-ink-soft tabular-nums">{breakdown(g.rows)}</p>
                </div>
                <p className="shrink-0 text-right">
                  <span className="block text-xl leading-none font-semibold tracking-tight tabular-nums">{g.rows.length}</span>
                  <span className="block text-micro font-semibold tracking-[.05em] text-ink-soft uppercase">open</span>
                </p>
              </div>
              {!g.key && (
                <p className="border-b border-line px-3.5 py-1.5 text-xs text-ink-soft">
                  Nobody owns these yet — assign each item below (orders have no assignee; they group by who created them).
                  {g.legacyTeam ? " Includes older rows assigned to \u201CTeam\u201D." : ""}
                </p>
              )}
              {!g.key && g.rows.length > 10 ? (<>
                <ul className="divide-y divide-line">{g.rows.slice(0, 5).map(renderItem)}</ul>
                <details className="border-t border-line">
                  <summary className="flex min-h-11 cursor-pointer items-center px-3.5 text-note font-semibold text-accent-deep">
                    Show remaining {g.rows.length - 5} unassigned items
                  </summary>
                  <ul className="divide-y divide-line border-t border-line">{g.rows.slice(5).map(renderItem)}</ul>
                </details>
              </>) : (
                <ul className="divide-y divide-line">{g.rows.map(renderItem)}</ul>
              )}
            </section>
          ))}
          {cappedAny && (
            <p className="text-xs text-ink-soft xl:col-span-2">
              Showing the first {CAP} open items per type — group counts cover the items shown.
            </p>
          )}
        </div>
        ) : (
        <div className="mt-2 grid items-start gap-2 xl:grid-cols-2">
          {canLeads && (
            <Section id="my-leads" title="My leads" count={leads.length}
              capped={leadRows.length > CAP} href="/admin/crm#leads" hrefLabel="Open CRM leads"
              empty="No open leads assigned to you.">
              {items.filter((i) => i.kind === "leads").map(renderItem)}
            </Section>
          )}
          {canDelivery && (
            <Section id="my-delivery" title="My delivery work"
              count={tasks.length + deliverables.length}
              capped={taskRows.length > CAP || deliverableRows.length > CAP}
              href="/admin/delivery" hrefLabel="Open delivery board"
              empty="No delivery tasks or deliverables assigned to you.">
              {items.filter((i) => i.kind === "delivery").map(renderItem)}
            </Section>
          )}
          {canSupport && (
            <Section id="my-support" title="My support tickets"
              count={tickets.length} capped={ticketRows.length > CAP}
              href="/admin/support" hrefLabel="Open support queue"
              empty="No support tickets assigned to you.">
              {items.filter((i) => i.kind === "support").map(renderItem)}
            </Section>
          )}
          {canOrders && (
            <Section id="my-orders" title="Pending orders you created"
              count={orders.length} capped={orderRows.length > CAP}
              href="/admin/crm?os=PENDING_PAYMENT#orders" hrefLabel="Open orders"
              empty="No pending orders created by you. Orders have no assignee — this list tracks manual orders you raised.">
              {items.filter((i) => i.kind === "orders").map(renderItem)}
            </Section>
          )}
        </div>
        )
      )}
      <p className="mt-2 text-micro leading-snug text-ink-faint">
        {scopeAll
          ? "Assign or reassign any lead, delivery item or support ticket from its row; pending orders have no assignee and group by who created them. Unassigned items are included so they can be picked up."
          : "Assignment comes from the assignee dropdowns in CRM, Delivery and Support. Unassigned work is not shown here — pick it up from the CRM saved views."}
      </p>
    </div>
  );
}

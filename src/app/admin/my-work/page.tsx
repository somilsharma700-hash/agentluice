import Link from "next/link";
import { ArrowRight, CircleCheckBig } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { istDayStart } from "@/lib/report-period";
import { WORK_BLOCKS, parseWorkBlock, workBlock } from "@/lib/work-blocks";
import { label, ORDER_LABEL, TASK_LABEL, DELIVERABLE_LABEL, fmtDate } from "@/lib/status";
import { Badge, Notice, buttonVariants } from "@/components/ui";
import { AssigneeSelect, loadAssignableStaff, type AssignableStaff } from "@/components/assignee-select";
import {
  assignLeadAction, assignTaskAction, assignDeliverableAction, assignTicketAction,
} from "./actions";
import {
  classifyLead, classifyOrder, classifyEmail, assigneeLabel, interestLabel, serviceLabel,
} from "@/lib/revenue";

export const metadata = { title: "Today's work — AgentLuice Admin" };
export const dynamic = "force-dynamic";

/* "Today's work": one home for a team member's open work.
   Assignment is stored as a staff email string ("" = unassigned,
   legacy "Team" rows count as unassigned) on Lead / ServiceTask /
   ServiceDeliverable / SupportTicket; orders have no assignee, so
   My work shows pending orders you created and Everyone counts
   every pending order, matching the bell and CRM. Every team
   member gets My work and may open Everyone (?scope=all, grouped
   by person, unassigned included); sections render only with the
   module view permission, and assigning from Everyone stays
   Owner/Admin only, enforced again in the assign actions. No
   record carries a demo/test label on screen. */

const CAP = 50;

const LEAD_NEXT: Record<string, string> = {
  NEW: "Make first contact",
  CONTACTED: "Follow up and qualify",
  QUALIFIED: "Send the proposal",
  PROPOSAL: "Follow up on the decision",
};
const TASK_NEXT: Record<string, string> = {
  SETUP: "Start the setup",
  IN_PROGRESS: "Finish and take it live",
  WAITING_CLIENT: "Waiting for the client — follow up if there is no response",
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
  if (!due) return <span className="text-xs text-ink-faint">No date</span>;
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
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 border-b border-line px-4 py-3">
        <h2 className="text-body font-semibold tracking-tight">
          {title} <span className="text-xs font-medium text-ink-soft tabular-nums">({count}{capped ? `+, showing first ${CAP}` : ""} open)</span>
        </h2>
        <Link href={href} className="inline-flex min-h-11 items-center gap-1 text-note font-semibold text-accent-deep hover:underline sm:min-h-0">
          {hrefLabel} <ArrowRight size={14} aria-hidden />
        </Link>
      </div>
      {count === 0
        ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3.5 py-3">
            <p className="min-w-0 flex-1 text-note text-ink-soft">{empty}</p>
            <Link href={href} className="inline-flex min-h-11 items-center rounded-lg border border-line-strong px-3 text-note font-semibold text-accent-deep">
              {hrefLabel}
            </Link>
          </div>
        )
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
      <Link href={href} className="flex min-h-11 flex-wrap items-center gap-x-2.5 gap-y-1 px-4 py-2.5 transition-colors hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none">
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
  // Today's work: every team member gets their own list, and every
  // member can open the Everyone view (grouped by person). Sections
  // stay module-permission gated; assigning from Everyone remains
  // Owner/Admin only, enforced again in the assign actions.
  const scopeAll = sp.scope === "all";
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
  const blockFilter = parseWorkBlock(sp.block);
  const hideDemo = false; // filter removed from UI; all work listed
  const canLeads = can(admin.role, "leads:view");
  const canDelivery = can(admin.role, "delivery:view");
  const canSupport = can(admin.role, "support:view");
  const canOrders = can(admin.role, "orders:view");

  const [leadStaff, deliveryStaff, supportStaff] = scopeAll && isOwnerTier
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
          // Everyone counts every pending order, matching the bell
          // and CRM; My work counts pending orders you created.
          where: scopeAll
            ? { status: "PENDING_PAYMENT" }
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
    /** Due/follow-up date for the time blocks; null = no date set. */
    due: Date | null;
    /** Everyone assign control data; null for orders (no assignee). */
    assign: {
      id: string; assignee: string; staff: AssignableStaff[];
      action: (fd: FormData) => Promise<void>;
    } | null;
  };
  const classBadge = (_cls: string) => null;
  const items: WorkItem[] = [
    ...leads.map((l): WorkItem => { const cls = classifyLead(l); return {
      key: `lead-${l.id}`, kind: "leads", person: l.assignee, cls, due: l.followUpAt,
      assign: { id: l.id, assignee: l.assignee, staff: leadStaff, action: assignLeadAction },
      href: `/admin/crm/leads/${l.id}`,
      title: l.business ? `${l.name} · ${l.business}` : l.name,
      meta: `${interestLabel(l.interest)} · ${l.email}`,
      badges: <>
        <Badge tone={l.status === "NEW" ? "warn" : "info"}>{l.status.charAt(0) + l.status.slice(1).toLowerCase()}</Badge>
        {classBadge(cls)}
      </>,
      next: LEAD_NEXT[l.status] ?? "Review this lead",
      right: <DuePill due={l.followUpAt} now={now} verb="follow-up" />,
    }; }),
    ...tasks.map((t): WorkItem => { const cls = classifyEmail(t.user.email); return {
      key: `task-${t.id}`, kind: "delivery", person: t.assignee, cls, due: t.dueAt,
      assign: { id: t.id, assignee: t.assignee, staff: deliveryStaff, action: assignTaskAction },
      href: `/admin/clients/${t.user.id}`,
      title: `${serviceLabel(t.service)} — ${t.user.name}`,
      meta: `Service task · ${t.user.email}`,
      badges: <>
        <Badge tone={t.status === "WAITING_CLIENT" ? "warn" : "info"}>{t.status === "WAITING_CLIENT" ? "Waiting for client" : label(TASK_LABEL, t.status)}</Badge>
        {classBadge(cls)}
      </>,
      next: TASK_NEXT[t.status] ?? "Review this task",
      right: <DuePill due={t.dueAt} now={now} verb="due" />,
    }; }),
    ...deliverables.map((d): WorkItem => { const cls = classifyEmail(d.user.email); return {
      key: `del-${d.id}`, kind: "delivery", person: d.assignee, cls, due: d.dueAt,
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
      next: DELIVERABLE_NEXT[d.status] ?? "Review this deliverable",
      right: <DuePill due={d.dueAt} now={now} verb="due" />,
    }; }),
    ...tickets.map((t): WorkItem => {
      const cls = (t.idemKey ?? "").startsWith("demo-seed-") || classifyEmail(t.user.email) === "demo"
        ? "demo" as const : classifyEmail(t.user.email);
      return {
      key: `ticket-${t.id}`, kind: "support", person: t.assignee, cls, due: null,
      assign: { id: t.id, assignee: t.assignee, staff: supportStaff, action: assignTicketAction },
      href: "/admin/support",
      title: t.subject,
      meta: `${t.user.name} · ${t.user.email}`,
      badges: <>
        <Badge tone={t.status === "OPEN" ? "warn" : "info"}>{t.status === "OPEN" ? "Open" : "Replied"}</Badge>
        {t.priority === "HIGH" && <Badge tone="danger">High priority</Badge>}
        {classBadge(cls)}
      </>,
      next: TICKET_NEXT[t.status] ?? "Review this ticket",
      right: null,
    }; }),
    ...orders.map((o): WorkItem => { const cls = classifyOrder(o); return {
      key: `order-${o.id}`, kind: "orders", person: o.createdBy, cls, due: null, assign: null,
      href: `/admin/clients/${o.user.id}`,
      title: `${o.itemName} — ${o.user.name}`,
      meta: `${rupees(o.amountPaise)} · created ${fmtDate(o.createdAt)} · ${o.user.email}`,
      badges: <>
        <Badge tone="pending">{label(ORDER_LABEL, o.status)}</Badge>
        {classBadge(cls)}
      </>,
      next: "Confirm payment with the client",
      right: null,
    }; }),
  ];
  const demoTestCount = items.filter((i) => i.cls !== "real").length;
  const afterDemo = hideDemo ? items.filter((i) => i.cls === "real") : items;
  const kindItems = kindFilter ? afterDemo.filter((i) => i.kind === kindFilter) : afterDemo;
  const visibleItems = blockFilter
    ? kindItems.filter((i) => workBlock(i.due, now) === blockFilter)
    : kindItems;
  const filterActive = !!blockFilter || (scopeAll && (!!kindFilter || hideDemo));
  const everyoneHref = (kind: string, demo: boolean) => {
    const params = new URLSearchParams({ scope: "all" });
    if (kind) params.set("kind", kind);
    if (demo) params.set("demo", "hide");
    if (blockFilter) params.set("block", blockFilter);
    return `/admin/my-work?${params}`;
  };
  const blockHref = (block: string) => {
    const params = new URLSearchParams();
    if (scopeAll) params.set("scope", "all");
    if (kindFilter) params.set("kind", kindFilter);
    if (block) params.set("block", block);
    const qs = params.toString();
    return qs ? `/admin/my-work?${qs}` : "/admin/my-work";
  };
  const blockCounts = WORK_BLOCKS.map((b) => ({
    ...b,
    count: kindItems.filter((i) => workBlock(i.due, now) === b.key).length,
  }));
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
      assign={scopeAll && isOwnerTier && it.assign ? (
        <form action={it.assign.action}
          className="flex items-center gap-1.5 border-t border-line/60 bg-surface-2/40 px-3.5 py-1.5">
          <input type="hidden" name="id" value={it.assign.id} />
          <input type="hidden" name="kind" value={kindFilter} />
          <input type="hidden" name="demo" value={hideDemo ? "hide" : ""} />
          <input type="hidden" name="block" value={blockFilter} />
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
  // Today focus (IST): follow-ups and delivery due today or overdue,
  // from the same rows listed below. Renewal reminders stay visible
  // here as well as in the notification bell and Overview.
  const todayStart = istDayStart(now);
  const todayEnd = new Date(todayStart.getTime() + 86400000);
  const dueDates = [
    ...leads.map((l) => l.followUpAt),
    ...tasks.map((t) => t.dueAt),
    ...deliverables.map((d) => d.dueAt),
  ].filter((d): d is Date => !!d);
  const overdueCount = dueDates.filter((d) => d < todayStart).length;
  const dueTodayCount = dueDates.filter((d) => d >= todayStart && d < todayEnd).length;
  const canClients = can(admin.role, "clients:view");
  const renewalsDue = canClients
    ? new Set((await db.subscription.findMany({
        where: { status: "ACTIVE", currentPeriodEnd: { gt: now, lte: new Date(now.getTime() + 7 * 86400000) } },
        select: { userId: true },
      })).map((sub) => sub.userId)).size
    : 0;

  return (
    <div className="rise min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 pb-1">
        <div className="min-w-0">
          <h1 className="display-md">Today&apos;s work</h1>
          <p className="mt-0.5 text-note text-ink-soft">
            {scopeAll ? "Everyone on the team, grouped by person." : "Your open work, most urgent first."}
          </p>
        </div>
        {(
          <div className="flex rounded-full border border-line-strong bg-surface p-0.5" role="group" aria-label="Whose work to show">
            <Link href="/admin/my-work" aria-current={!scopeAll ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full px-3.5 text-note font-semibold sm:min-h-9 ${!scopeAll ? "bg-accent text-white" : "text-ink-soft hover:text-accent-deep"}`}>
              My work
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

      <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft tabular-nums" aria-label="Today summary">
        <span><strong className="font-semibold text-danger">{overdueCount}</strong> overdue</span>
        <span><strong className="font-semibold text-ink">{dueTodayCount}</strong> due today</span>
        <span><strong className="font-semibold text-ink">{total}</strong> open {scopeAll ? "across the team" : "assigned to you"}</span>
        {canClients && (
          <Link href="/admin/clients?f=expiring" className="font-semibold text-accent-deep hover:underline">
            {renewalsDue} renewal{renewalsDue === 1 ? "" : "s"} due in 7 days
          </Link>
        )}
      </p>

      {summary.length > 0 && (
        <ul className={`mt-3 grid grid-cols-2 gap-2 sm:gap-3 ${summary.length >= 4 ? "sm:grid-cols-4" : summary.length === 3 ? "sm:grid-cols-3" : ""}`} aria-label="Open work by type">
          {summary.map(([name, n, href, active]) => (
            <li key={name} className="contents">
              {/* Phone: count + label on one compact line (0-count tiles
                  were tall/void-heavy stacked); sm+ keeps the KPI tile.
                  In Everyone the tile is the type filter; the active
                  tile is ringed and clicking it clears the filter. */}
              <a href={href} aria-current={active ? "page" : undefined}
                title={scopeAll ? (active ? `Showing ${name.toLowerCase()} only — tap to show all types` : `Show ${name.toLowerCase()} only`) : undefined}
                className={`admin-kpi flex min-h-11 items-center gap-2 px-3 py-2.5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none sm:block sm:px-4 sm:py-3.5 ${active ? "border-accent ring-1 ring-accent" : ""}`}>
                <span className="block text-xl leading-none font-semibold tracking-tight tabular-nums sm:text-display-sm">{n}</span>
                <span className="block text-micro leading-tight font-semibold tracking-[.05em] text-ink-soft uppercase sm:mt-1">{name} open</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {total > 0 && (
        <div className="mt-3">
          <h2 className="text-note font-semibold tracking-tight">Plan your day</h2>
          <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3" aria-label="Work by time block">
            {blockCounts.map((b) => {
              const active = blockFilter === b.key;
              return (
                <li key={b.key} className="contents">
                  <a href={blockHref(active ? "" : b.key)} aria-current={active ? "page" : undefined}
                    title={active ? `Showing ${b.label.toLowerCase()} only — tap to show all work` : `Show ${b.label.toLowerCase()} only`}
                    className={`admin-kpi flex min-h-11 items-center gap-2 px-3 py-2.5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none sm:block sm:px-4 sm:py-3 ${active ? "border-accent ring-1 ring-accent" : ""}`}>
                    <span className={`block text-xl leading-none font-semibold tracking-tight tabular-nums sm:text-display-sm ${b.key === "overdue" && b.count > 0 ? "text-danger" : ""}`}>{b.count}</span>
                    <span className="block min-w-0">
                      <span className="block text-micro leading-tight font-semibold tracking-[.05em] text-ink-soft uppercase sm:mt-1">{b.label}</span>
                      <span className="block text-micro leading-tight text-ink-faint">{b.hint}</span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {filterActive && total > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-note">
          <span className="text-ink-soft tabular-nums">Showing {visibleItems.length} of {total} open items{kindFilter ? ` · ${kindFilter === "orders" ? "pending orders" : kindFilter} only` : ""}{blockFilter ? ` · ${WORK_BLOCKS.find((b) => b.key === blockFilter)?.label.toLowerCase()} only` : ""}</span>
          <a href={scopeAll ? "/admin/my-work?scope=all" : "/admin/my-work"} className="inline-flex min-h-11 items-center font-semibold text-accent-deep hover:underline sm:min-h-9">Clear filter</a>
        </div>
      )}

      {total === 0 ? (
        <div className="panel mt-3 px-4 py-10 text-center">
          <CircleCheckBig size={28} aria-hidden className="mx-auto text-success" />
          <h2 className="mt-2 text-body font-semibold tracking-tight">
            {scopeAll ? "No open assigned work" : "Nothing assigned to you right now"}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-note leading-relaxed text-ink-soft">
            {scopeAll ? "Nothing open across the team." : "New assignments will appear here."}
          </p>
          <p className="mt-3 flex flex-wrap justify-center gap-2">
            {canLeads && <Link href="/admin/crm?view=unassigned#leads" className={buttonVariants({ variant: "outline", size: "sm" })}>View unassigned leads</Link>}
            <Link href="/admin" className={buttonVariants({ variant: "outline", size: "sm" })}>Back to Overview</Link>
          </p>
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="panel mt-3 px-4 py-10 text-center">
          <h2 className="text-body font-semibold tracking-tight">No items match this filter</h2>
          <p className="mx-auto mt-1 max-w-md text-note leading-relaxed text-ink-soft">
            {total} open item{total === 1 ? " is" : "s are"} hidden by the current filter.
          </p>
          <p className="mt-3">
            <a href={scopeAll ? "/admin/my-work?scope=all" : "/admin/my-work"} className={buttonVariants({ variant: "outline", size: "sm" })}>
              Show all open work
            </a>
          </p>
        </div>
      ) : (
        scopeAll ? (
        <div className={`mt-3 grid items-start gap-3 ${groups.length > 1 ? "xl:grid-cols-2" : ""}`}>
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
                  {isOwnerTier ? "Nobody owns these yet — assign each item below." : "Nobody owns these yet."} Orders have no assignee; they group by who created them.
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
        <div className="mt-3 grid items-start gap-3 xl:grid-cols-2">
          {canLeads && (
            <Section id="my-leads" title="Leads assigned to you" count={visibleItems.filter((i) => i.kind === "leads").length}
              capped={leadRows.length > CAP} href="/admin/crm#leads" hrefLabel="Open leads in CRM"
              empty="No open leads assigned to you.">
              {visibleItems.filter((i) => i.kind === "leads").map(renderItem)}
            </Section>
          )}
          {canDelivery && (
            <Section id="my-delivery" title="Delivery work assigned to you"
              count={visibleItems.filter((i) => i.kind === "delivery").length}
              capped={taskRows.length > CAP || deliverableRows.length > CAP}
              href="/admin/delivery" hrefLabel="Open the delivery board"
              empty="No delivery tasks or deliverables assigned to you.">
              {visibleItems.filter((i) => i.kind === "delivery").map(renderItem)}
            </Section>
          )}
          {canSupport && (
            <Section id="my-support" title="Support tickets assigned to you"
              count={visibleItems.filter((i) => i.kind === "support").length} capped={ticketRows.length > CAP}
              href="/admin/support" hrefLabel="Open the support queue"
              empty="No support tickets assigned to you.">
              {visibleItems.filter((i) => i.kind === "support").map(renderItem)}
            </Section>
          )}
          {canOrders && (
            <Section id="my-orders" title="Pending orders you created"
              count={visibleItems.filter((i) => i.kind === "orders").length} capped={orderRows.length > CAP}
              href="/admin/crm?os=PENDING_PAYMENT#orders" hrefLabel="Open orders in CRM"
              empty="No pending orders created by you.">
              {visibleItems.filter((i) => i.kind === "orders").map(renderItem)}
            </Section>
          )}
        </div>
        )
      )}
    </div>
  );
}

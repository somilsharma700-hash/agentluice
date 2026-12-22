import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, normalizeRole } from "@/lib/rbac";
import { rupees } from "@/lib/catalog";
import {
  isActive, label, ORDER_LABEL, INVOICE_LABEL, DOMAIN_LABEL, TASK_LABEL,
  DELIVERABLE_LABEL, fmtDate,
} from "@/lib/status";
import {
  adminLeadAction, adminTaskAction, adminOrderWrapAction, adminInvoiceWrapAction,
  adminDomainWrapAction, adminDeliverableWrapAction, adminToggleUserAction,
  adminResetPasswordWrapAction, adminSendResetLinkWrapAction, adminResolveTicketWrapAction,
  adminSupportReplyAction, adminClientNoteAction, adminSubscriptionAction,
  chooseClientProfilePurposeAction,
} from "@/lib/admin-actions";
import { Badge, Notice, Table, Th, Td, inputCls, btnGhost, buttonVariants, MetaLabel } from "@/components/ui";
import { Breadcrumb } from "@/components/breadcrumb";
import {
  PROFILE_PURPOSES, PROFILE_PURPOSE_LABELS, isProfilePurpose, recordClientProfileView,
  groupsForPurpose, PROFILE_PURPOSE_COOKIE,
} from "@/lib/client-profile";
import { realPaidTotal, demoPaidTotal, testPaidTotal, classifyOrder, assigneeLabel, serviceLabel } from "@/lib/revenue";
import { AssigneeSelect, loadAssignableStaff } from "@/components/assignee-select";
import { StepUpField } from "@/components/step-up-field";
import { ConfirmButton } from "@/components/admin-confirm";
import { clientHealthScore, supportWaitingSince } from "@/lib/workflow";
import { ScorePill } from "@/components/workflow-bits";
export const dynamic = "force-dynamic";

const sel = "rounded-lg border border-line-strong bg-surface px-2 py-1.5 text-note font-medium";
const dense = "mt-2 text-note [&_td]:py-1.5 [&_th]:py-1.5";
const h2 = "flex flex-wrap items-baseline gap-2 border-b border-line pb-2.5 text-body font-semibold tracking-tight";
const empty = "mt-3 rounded-xl border border-dashed border-line-strong px-4 py-4 text-center text-note text-ink-soft";

export default async function ClientProfile({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const admin = await requirePermission("clients:view");
  const { id } = await params;
  const sp = await searchParams;
  const role = normalizeRole(admin.role);

  // Purpose + audit gate (docs/48): no client data is queried until a
  // purpose is stated and the access is recorded — fail-closed, same
  // gate as /api/admin/clients/[id]. The picker itself shows no client
  // identity.
  const remembered = (await cookies()).get(PROFILE_PURPOSE_COOKIE)?.value ?? "";
  const rememberedPurpose = remembered.startsWith(`${admin.id}:`)
    ? remembered.slice(admin.id.length + 1) : "";
  const purpose = sp.change === "1" ? ""
    : isProfilePurpose(sp.purpose) ? sp.purpose
    : rememberedPurpose;
  if (!isProfilePurpose(purpose)) {
    return (
      <div className="rise">
        <div className="mt-2 border-b border-line pb-3">
          <Link href="/admin/clients" className="text-note font-semibold text-accent-deep hover:underline">← Clients</Link>
          <h1 className="display-md mt-1">Open client profile</h1>
          <p className="mt-0.5 text-note text-ink-soft">Pick a reason — audit-logged, remembered 7 days here (Account review: every time).</p>
        </div>
        {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
        <ul className="panel mt-3 divide-y divide-line overflow-hidden">
          {PROFILE_PURPOSES.map((pp) => (
            <li key={pp}>
              <form action={chooseClientProfilePurposeAction}>
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="purpose" value={pp} />
                <button className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left text-body font-medium transition-colors hover:bg-surface-2">
                  {PROFILE_PURPOSE_LABELS[pp]}
                  <span aria-hidden className="text-ink-faint">→</span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  // Existence check (id only, no profile fields) so a bad id 404s
  // without writing a misleading audit row.
  const exists = await db.user.findFirst({ where: { id, role: "CLIENT" }, select: { id: true } });
  if (!exists) notFound();
  if (!(await recordClientProfileView(admin, id, purpose))) {
    return (
      <div className="rise mt-5">
        <Notice tone="err">Access could not be recorded in the audit log, so the profile was not opened. Try again.</Notice>
        <p className="mt-4"><Link href="/admin/clients" className={buttonVariants({ variant: "outline", size: "sm" })}>All clients</Link></p>
      </div>
    );
  }
  const back = `/admin/clients/${id}?purpose=${purpose}`;
  // Role ∩ purpose minimisation: billing does not see support/notes, etc.
  const groups = groupsForPurpose(role, purpose);

  const client = await db.user.findFirst({
    where: { id, role: "CLIENT" },
    select: {
      id: true, name: true, email: true, phone: true, disabled: true,
      emailVerifiedAt: true, mustChangePassword: true, createdAt: true,
      subscriptions: { orderBy: { createdAt: "desc" }, include: { plan: { select: { name: true, slug: true } } } },
      orders: { orderBy: { createdAt: "desc" }, take: 30, include: { invoice: true } },
      sites: { orderBy: { updatedAt: "desc" }, include: { template: { select: { name: true, tier: true } } } },
      domains: { orderBy: { createdAt: "desc" } },
      tickets: { orderBy: { createdAt: "desc" }, take: 10, include: { replies: { orderBy: { createdAt: "asc" } } } },
      serviceTasks: { orderBy: { updatedAt: "desc" } },
      deliverables: { orderBy: { createdAt: "desc" }, take: 20 },
      templatePurchases: { include: { template: { select: { name: true } } } },
      _count: { select: { orders: true, sites: true, tickets: true, deliverables: true } },
    },
  });
  if (!client) notFound();
  const c = client!;
  const [leads, events, notes, aiAgg, lastSession, leadsTotal, notesTotal, openTicketsTotal, openTicketRows, pendingOrdersTotal] = await Promise.all([
    db.lead.findMany({
      where: { OR: [{ userId: c.id }, { email: c.email }] },
      orderBy: { createdAt: "desc" }, take: 10,
    }),
    db.event.findMany({ where: { userId: c.id }, orderBy: { createdAt: "desc" }, take: 30 }),
    db.auditLog.findMany({
      where: { action: "client-note", detail: { startsWith: `${c.id}: ` } },
      orderBy: { createdAt: "desc" }, take: 20,
    }),
    groups.has("aiUsage")
      ? db.aiCallLog.aggregate({ where: { userId: c.id }, _count: true, _sum: { tokensIn: true, tokensOut: true, costMicroPaise: true } })
      : Promise.resolve(null),
    db.session.findFirst({ where: { userId: c.id }, orderBy: { createdAt: "desc" }, select: { createdAt: true, expiresAt: true } }),
    db.lead.count({ where: { OR: [{ userId: c.id }, { email: c.email }] } }),
    db.auditLog.count({ where: { action: "client-note", detail: { startsWith: `${c.id}: ` } } }),
    db.supportTicket.count({ where: { userId: c.id, status: { not: "RESOLVED" } } }),
    // Health inputs use full counts, not the paged lists above.
    db.supportTicket.findMany({
      where: { userId: c.id, status: { not: "RESOLVED" } },
      select: { status: true, createdAt: true, replies: { select: { authorRole: true, createdAt: true } } },
    }),
    db.order.count({ where: { userId: c.id, status: "PENDING_PAYMENT" } }),
  ]);

  const activeSubs = c.subscriptions.filter((s) => isActive(s));
  const paidRows = await db.order.findMany({
    where: { userId: c.id, status: "PAID" },
    select: { status: true, testMode: true, amountPaise: true, paymentRef: true, idemKey: true },
  }).then((rows) => rows.map((o) => ({ ...o, user: { email: c.email } })));
  // Assignee dropdown options (Support pattern): only staff who can work
  // that item type; loaded only when this viewer can edit it.
  const [deliveryStaff, leadStaff] = await Promise.all([
    can(role, "delivery:edit") ? loadAssignableStaff("delivery:edit") : Promise.resolve([]),
    can(role, "leads:edit") ? loadAssignableStaff("leads:edit") : Promise.resolve([]),
  ]);
  const paidTotal = realPaidTotal(paidRows);
  const demoTotal = demoPaidTotal(paidRows);
  const testTotal = testPaidTotal(paidRows);
  const openTickets = openTicketsTotal;
  // Health blends orders/support/delivery/website: shown only when
  // this purpose+role already exposes all of those groups.
  const health = groups.has("orders") && groups.has("support") && groups.has("delivery")
    && groups.has("website") && can(role, "orders:view") && can(role, "support:view")
    ? clientHealthScore({
        disabled: c.disabled, subscriptions: c.subscriptions, tasks: c.serviceTasks,
        openTickets,
        unansweredTickets: openTicketRows.filter((t) => supportWaitingSince(t) !== null).length,
        publishedSites: c.sites.filter((x) => x.status === "PUBLISHED").length,
        draftSites: c.sites.filter((x) => x.status !== "PUBLISHED").length,
        paidOrders: paidRows.filter((o) => !o.testMode).length,
        pendingOrders: pendingOrdersTotal,
      })
    : null;
  // Timeline is scrubbed like every other section: order entries need
  // orders group+permission, notes need the notes group, raw events are
  // account-review only. Nothing reaches the HTML for other roles/purposes.
  const timeline = [
    { at: c.createdAt, text: "Account created" },
    ...(purpose === "account-review"
      ? events.map((e) => ({ at: e.createdAt, text: `${e.type}${e.detail ? ` — ${e.detail}` : ""}` }))
      : []),
    ...(groups.has("orders") && can(role, "orders:view")
      ? c.orders.map((o) => ({ at: o.createdAt, text: `Order ${o.itemName} · ${rupees(o.amountPaise)} · ${label(ORDER_LABEL, o.status)}` }))
      : []),
    ...(groups.has("notes")
      ? notes.map((n) => ({ at: n.createdAt, text: `Team note by ${assigneeLabel(n.actor)}: ${n.detail.slice(c.id.length + 2)}` }))
      : []),
  ].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 30);

  const allStats: [string, string, string][] = [
    ["Active services", String(activeSubs.length), activeSubs.map((s) => s.plan.name).join(", ") || "No active plan"],
    ["Paid total", rupees(paidTotal),
      [
        `${c._count.orders} orders in total`,
      ].filter(Boolean).join(" · ")],
    ["Websites", String(c.sites.length), `${c.sites.filter((s) => s.status === "PUBLISHED").length} published`],
    ["Open tickets", String(openTickets), `${c._count.tickets} tickets in total`],
  ];

  const stats = allStats.filter(([t]) =>
    t.startsWith("Paid total") ? groups.has("orders") && can(role, "orders:view")
    : t.startsWith("Open tickets") ? groups.has("support") && can(role, "support:view")
    : t.startsWith("Websites") ? groups.has("website")
    : groups.has("services"));
  return (
    <div className="rise">
      <div className="mt-2 border-b border-line pb-3">
        <Breadcrumb items={[["Admin", "/admin"], ["Clients", "/admin/clients"], [c.name]]} />
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="display-md">{c.name}</h1>
          {c.disabled ? <Badge tone="expired">Disabled</Badge> : <Badge tone="active">Account active</Badge>}
          {c.emailVerifiedAt ? <Badge tone="active">Email verified</Badge> : <Badge tone="pending">Email not verified</Badge>}
          {c.mustChangePassword && <Badge tone="pending">Must change password</Badge>}
          {health && <ScorePill label="Client health" score={health} />}
        </div>
        <p className="mt-0.5 text-note text-ink-soft">
          <a className="underline" href={`mailto:${c.email}`}>{c.email}</a>
          {c.phone && <> · <a className="underline" href={`tel:${c.phone}`}>{c.phone}</a>
            {" · "}<a className="underline" href={`https://wa.me/${c.phone.replace(/[^0-9]/g, "")}`}>WhatsApp</a></>}
          {" "}· Joined {fmtDate(c.createdAt)}
          {lastSession ? ` · Last sign-in ${fmtDate(lastSession.createdAt)}` : " · No active session"}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/admin/clients" className={buttonVariants({ variant: "outline", size: "sm" })}>All clients</Link>
          <Link href={`/admin/crm?q=${encodeURIComponent(c.email)}`} className={buttonVariants({ variant: "outline", size: "sm" })}>In CRM</Link>
          {can(role, "delivery:view") && <Link href={`/admin/delivery?q=${encodeURIComponent(c.email)}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Delivery board</Link>}
          {can(role, "support:view") && <Link href={`/admin/support?s=ALL&q=${encodeURIComponent(c.email)}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Support queue</Link>}
          <span className="ml-auto text-xs text-ink-soft">Opened for: {PROFILE_PURPOSE_LABELS[purpose]} · recorded in audit log ·{" "}
            <Link href={`/admin/clients/${id}?change=1`} className="font-semibold text-accent-deep hover:underline">Change purpose</Link></span>
        </div>
      </div>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-4"><Notice>{sp.notice}</Notice></div>}

      <nav aria-label="Client profile sections" className="mt-4 flex flex-wrap gap-1.5">
        {([
          ...(groups.has("services") ? [["Services", "#services"]] : []),
          ...(groups.has("orders") && can(role, "orders:view") ? [["Orders & invoices", "#orders"]] : []),
          ...(groups.has("website") ? [["Websites", "#websites"]] : []),
          ...(groups.has("support") && can(role, "support:view") ? [["Support", "#support"]] : []),
          ...(can(role, "leads:view") && (purpose === "sales" || purpose === "account-review") ? [["Leads", "#leads"]] : []),
          ...(groups.has("notes") ? [["Notes", "#notes"]] : []),
          ["Timeline", "#timeline"],
        ] as [string, string][]).map(([label,href]) => (
          <a key={href} href={href} className="inline-flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-3.5 py-2 text-note font-semibold text-ink-soft hover:border-accent hover:text-accent-deep">{label}</a>
        ))}
      </nav>
      <dl className="panel mt-3 grid grid-cols-2 overflow-hidden divide-line max-lg:[&>*:nth-child(odd)]:border-r lg:grid-cols-4 lg:divide-x">
        {stats.map(([t, v, sub], i) => (
          <div key={t} className={`px-4 py-3 ${i >= 2 ? "border-t border-line lg:border-t-0" : ""}`}>
            <MetaLabel as="dt" className="text-ink-soft">{t}</MetaLabel>
            <dd className="mt-1 text-display-sm leading-none font-semibold tracking-tight tabular-nums">{v}</dd>
            <dd className="mt-1.5 text-xs text-ink-soft">{sub}</dd>
          </div>
        ))}
      </dl>

      {groups.has("actions") && (
        <section id="actions" className="panel mt-3 scroll-mt-44 p-4 sm:scroll-mt-36" aria-label="Account actions">
          <h2 className={h2}>Account actions</h2>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            {can(role, "team:edit") && (
              <details>
                <summary className={`${btnGhost} cursor-pointer list-none whitespace-nowrap`}>Reset password</summary>
              <form action={adminResetPasswordWrapAction} className="mt-2 flex flex-wrap items-end gap-1.5">
                <input type="hidden" name="id" value={c.id} /><input type="hidden" name="returnTo" value={back} />
                <div>
                  <MetaLabel as="label" htmlFor="cp-password" className="block text-ink-soft">New password</MetaLabel>
                  <input id="cp-password" name="password" type="password" required minLength={8} autoComplete="new-password"
                    placeholder="New password" className={`${inputCls} mt-1.5 w-44 py-1.5 text-note`} />
                </div>
                <StepUpField id="stepup-reset-password" />
                <button className={`${btnGhost} whitespace-nowrap`}>Set password</button>
              </form>
              </details>
            )}
            {can(role, "support:edit") && !can(role, "team:edit") && (
              <form action={adminSendResetLinkWrapAction}>
                <input type="hidden" name="id" value={c.id} /><input type="hidden" name="returnTo" value={back} />
                <button className={btnGhost}>Email password reset link</button>
              </form>
            )}
            {can(role, "team:edit") && (
              <form action={adminToggleUserAction} className="flex items-center gap-1.5">
                <input type="hidden" name="id" value={c.id} /><input type="hidden" name="returnTo" value={back} />
                <StepUpField id="stepup-toggle-user" />
                <ConfirmButton className={btnGhost} message={c.disabled ? "Enable this account? The client will be able to sign in again." : "Disable this account? The client is signed out and cannot sign in until re-enabled."}>{c.disabled ? "Enable account" : "Disable account"}</ConfirmButton>
              </form>
            )}
            <details className="w-full text-xs text-ink-soft">
              <summary className="cursor-pointer font-medium">How password reset works</summary>
              <p className="mt-1 max-w-md leading-relaxed">Only the Owner/Admin can set a password directly; others email a reset link. Reset ends sessions, disabling blocks sign-in, and every action is audit-logged.</p>
            </details>
          </div>
        </section>
      )}

      {groups.has("services") && (
        <section className="panel mt-3 p-3">
          <h2 id="services" className={`${h2} scroll-mt-44 sm:scroll-mt-36`}>Services & delivery</h2>
          {c.subscriptions.length ? (
            <Table className={dense}>
              <thead><tr><Th>Plan</Th><Th>Billing</Th><Th>Status</Th><Th>Period ends</Th><Th>Operate</Th></tr></thead>
              <tbody>{c.subscriptions.map((s) => (
                <tr key={s.id}>
                  <Td className="font-medium">{s.plan.name}</Td>
                  <Td>{s.billing.toLowerCase()}</Td>
                  <Td><Badge tone={isActive(s) ? "active" : "pending"}>{isActive(s) ? "Active" : s.status.replaceAll("_", " ").toLowerCase()}</Badge>
                    {s.cancelAtPeriodEnd && <span className="ml-1.5 text-ink-soft">cancels at period end</span>}</Td>
                  <Td className="tabular-nums">{fmtDate(s.currentPeriodEnd)}</Td>
                  <Td>
                    {can(role, "orders:edit") ? (
                      <form action={adminSubscriptionAction} className="flex flex-wrap items-center gap-1.5">
                        <input type="hidden" name="id" value={s.id} /><input type="hidden" name="returnTo" value={back} />
                        <select name="action" defaultValue="EXTEND" className={sel} aria-label="Subscription action">
                          <option value="EXTEND">Extend</option>
                          <option value="PAUSE">Pause at period end</option>
                          <option value="RESUME">Resume</option>
                        </select>
                        <input name="days" type="number" min="1" max="365" defaultValue="30"
                          className={`${inputCls} w-20 py-1.5 text-note`} aria-label="Extension days" />
                        <StepUpField id={`stepup-sub-${s.id}`} />
                        <ConfirmButton className={btnGhost}
                          message="Apply this subscription change? The client is notified and it is written to the audit log.">
                          Apply
                        </ConfirmButton>
                      </form>
                    ) : <span className="text-ink-faint">—</span>}
                  </Td>
                </tr>))}
              </tbody>
            </Table>
          ) : <p className={empty}>No plan purchased yet. <Link href="/admin/crm#leads" className="font-semibold text-accent-deep hover:underline">Open leads in CRM</Link></p>}
          {c.templatePurchases.length > 0 && (
            <p className="mt-3 text-note text-ink-soft">Premium templates owned: {c.templatePurchases.map((t) => t.template.name).join(", ")}</p>
          )}
          {c.serviceTasks.length > 0 && (
            <Table className={dense}>
              <thead><tr><Th>Service task</Th><Th>Status / assign / client note</Th></tr></thead>
              <tbody>{c.serviceTasks.map((t) => (
                <tr key={t.id}>
                  <Td className="font-medium">{serviceLabel(t.service)}<br />
                    <span className="text-xs text-ink-soft">{t.deliveryMode.replaceAll("_", " ").toLowerCase()}{t.dueAt ? ` · due ${fmtDate(t.dueAt)}` : ""}</span></Td>
                  <Td>
                    {can(role, "delivery:edit") ? (
                      <form action={adminTaskAction} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="id" value={t.id} /><input type="hidden" name="returnTo" value={back} />
                        <select name="status" defaultValue={t.status} className={sel} aria-label="Delivery status">
                          <option value="SETUP">Setting up</option><option value="IN_PROGRESS">In progress</option>
                          <option value="WAITING_CLIENT">Waiting for client</option><option value="LIVE">Live</option>
                        </select>
                        <AssigneeSelect staff={deliveryStaff} value={t.assignee} className={`${sel} w-44 max-w-full min-h-10`} />
                        <select name="deliveryMode" defaultValue={t.deliveryMode} className={sel} aria-label="Who delivers this service">
                          <option value="TEAM">Our team delivers</option><option value="OWNER">Owner delivers</option>
                          <option value="PARTNER">Partner delivers</option><option value="SELF_SERVE">Client self-serve</option>
                        </select>
                        <input name="note" defaultValue={t.note} className={`${inputCls} w-64 py-1.5 text-note`} aria-label="Note the client sees" />
                        <button className={btnGhost}>Save</button>
                      </form>
                    ) : <span>{label(TASK_LABEL, t.status)}{t.assignee ? ` · ${assigneeLabel(t.assignee)}` : ""} · {t.note}</span>}
                  </Td>
                </tr>))}
              </tbody>
            </Table>
          )}
          {c.deliverables.length > 0 && (
            <>
              <MetaLabel as="h3" className="mt-5 text-ink-soft">Deliverables ({c._count.deliverables})</MetaLabel>
              {c._count.deliverables > c.deliverables.length && <p className="mt-1 text-note text-ink-soft">Showing the latest {c.deliverables.length} of {c._count.deliverables} deliverables.</p>}
              <Table className={dense}>
                <thead><tr><Th>Deliverable</Th><Th>Status</Th><Th>Move</Th></tr></thead>
                <tbody>{c.deliverables.map((d) => (
                  <tr key={d.id}>
                    <Td>{d.title}<br /><span className="text-ink-soft">{serviceLabel(d.service)} · {fmtDate(d.createdAt)}{d.assignee ? ` · ${assigneeLabel(d.assignee)}` : ""}{d.clientNote ? ` · client: “${d.clientNote}”` : ""}</span></Td>
                    <Td><Badge tone={d.status === "APPROVED" || d.status === "DELIVERED" ? "active" : "pending"}>{label(DELIVERABLE_LABEL, d.status)}</Badge></Td>
                    <Td>
                      {can(role, "delivery:edit") && (
                        <form action={adminDeliverableWrapAction} className="flex items-center gap-2">
                          <input type="hidden" name="id" value={d.id} /><input type="hidden" name="returnTo" value={back} />
                          <input type="hidden" name="title" value={d.title} />
                          <input type="hidden" name="note" value={d.note} />
                          <input type="hidden" name="assignee" value={d.assignee} />
                          <select name="status" defaultValue={d.status}
                            className={sel} aria-label="Deliverable status">
                        {d.status === "APPROVED" && <option value="APPROVED">Approved (current)</option>}
                        {d.status === "CHANGES_REQUESTED" && <option value="CHANGES_REQUESTED">Changes requested (current)</option>}
                        {d.status === "DELIVERED" && <option value="DELIVERED">Delivered (current)</option>}
                            <option value="QUEUED">In queue</option><option value="IN_PROGRESS">In progress</option>
                            <option value="WAITING_APPROVAL">Send for approval</option>
                            {d.status === "APPROVED" && <option value="DELIVERED">Mark delivered</option>}
                          </select>
                          <button className={btnGhost}>Save</button>
                        </form>
                      )}
                    </Td>
                  </tr>))}
                </tbody>
              </Table>
              <p className="mt-2 text-xs text-ink-soft">Approved / changes-requested are the client&apos;s decision — the team can only send for approval, rework, or mark an approved item delivered.</p>
            </>
          )}
        </section>
      )}

      {groups.has("orders") && can(role, "orders:view") && (
        <section className="panel mt-3 p-3">
          <h2 id="orders" className={`${h2} scroll-mt-44 sm:scroll-mt-36`}>Orders & invoices <span className="text-ink-soft tabular-nums">({c._count.orders})</span></h2>
          {c._count.orders > c.orders.length && <p className="mt-2 text-note text-ink-soft">Showing the latest {c.orders.length} of {c._count.orders} orders.</p>}
          {c.orders.length ? (
            <Table className={dense}>
              <thead><tr><Th>Item</Th><Th className="text-right">Amount</Th><Th>Status</Th><Th>Invoice</Th><Th>Actions</Th></tr></thead>
              <tbody>{c.orders.map((o) => (
                <tr key={o.id}>
                  <Td>{o.itemName} · {o.billing === "ONE_TIME" ? "One-time" : o.billing.toLowerCase()}
                    <br /><span className="text-xs text-ink-soft">{fmtDate(o.createdAt)}{o.paymentRef ? ` · ${o.paymentRef}` : ""}{o.refundedPaise ? ` · refunded ${rupees(o.refundedPaise)}` : ""}</span></Td>
                  <Td className="text-right font-semibold tabular-nums">{rupees(o.amountPaise)}</Td>
                  <Td><span className="flex flex-wrap items-center gap-1">
                      <Badge tone={o.status === "PAID" && classifyOrder({ ...o, user: { email: c.email } }) === "real" ? "active" : o.status === "PENDING_PAYMENT" ? "pending" : "expired"}>{label(ORDER_LABEL, o.status)}</Badge>
                    </span></Td>
                  <Td>
                    {o.invoice ? (
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs">{o.invoice.number}</span>
                        <span className="text-ink-soft">{label(INVOICE_LABEL, o.invoice.status)}</span>
                        {can(role, "invoices:view") && (
                          <a href={`/admin/invoices/${o.invoice.id}`} className="font-semibold text-accent-deep hover:underline">View invoice PDF</a>
                        )}
                        {can(role, "invoices:edit") && (
                          <form action={adminInvoiceWrapAction} className="flex items-center gap-1.5">
                            <input type="hidden" name="orderId" value={o.id} /><input type="hidden" name="returnTo" value={back} />
                            <select name="status" defaultValue={o.invoice.status} className={sel} aria-label="Invoice status">
                              <option value="ISSUED">Issued</option><option value="PAID">Paid</option><option value="VOID">Void invoice</option>
                            </select>
                            <ConfirmButton className={btnGhost} confirmWhenSelect={{ name: "status", value: "VOID" }}
                              message={`Void invoice ${o.invoice.number}? It will no longer count as payable. This cannot be undone here.`}>Save</ConfirmButton>
                          </form>
                        )}
                      </span>
                    ) : can(role, "invoices:edit") ? (
                      <form action={adminInvoiceWrapAction}>
                        <input type="hidden" name="orderId" value={o.id} /><input type="hidden" name="returnTo" value={back} />
                        <button className={btnGhost}>Raise invoice</button>
                      </form>
                    ) : "—"}
                  </Td>
                  <Td>
                    <div className="flex flex-wrap gap-1.5">
                      {o.status === "PENDING_PAYMENT" && can(role, "refunds:approve") && (
                        <form action={adminOrderWrapAction} className="flex flex-wrap items-center gap-1.5">
                          <input type="hidden" name="orderId" value={o.id} /><input type="hidden" name="returnTo" value={back} />
                          <StepUpField id={`stepup-markpaid-${o.id}`} />
                          <button name="action" value="MARK_PAID" className={btnGhost}>Mark paid & activate</button>
                        </form>
                      )}
                      {o.status === "PENDING_PAYMENT" && can(role, "orders:edit") && (
                        <form action={adminOrderWrapAction}>
                          <input type="hidden" name="orderId" value={o.id} /><input type="hidden" name="returnTo" value={back} />
                          <ConfirmButton name="action" value="CANCEL" className={btnGhost} message={`Cancel this pending order for ${c.name}?`}>Cancel order</ConfirmButton>
                        </form>
                      )}
                      {o.status === "PAID" && can(role, "refunds:approve") && (
                        <form action={adminOrderWrapAction} className="flex flex-wrap items-center gap-1.5">
                          <input type="hidden" name="orderId" value={o.id} /><input type="hidden" name="returnTo" value={back} />
                          <StepUpField id={`stepup-refund-${o.id}`} />
                          <ConfirmButton name="action" value="REFUND" className={btnGhost} message={`Refund this order for ${c.name} and revoke access? The invoice is voided.`}>Refund & revoke</ConfirmButton>
                        </form>
                      )}
                    </div>
                  </Td>
                </tr>))}
              </tbody>
            </Table>
          ) : <p className={empty}>No orders yet. <Link href="/admin/crm?tab=orders#orders" className="font-semibold text-accent-deep hover:underline">Open orders in CRM</Link></p>}
          <p className="mt-2 text-xs leading-relaxed text-ink-soft">
            Refund &amp; revoke cancels the service/template access and voids the invoice here.
            Money movement for a gateway payment is completed in Razorpay; its refund webhook
            then syncs this record automatically.
          </p>
        </section>
      )}

      {groups.has("website") && (
        <section className="panel mt-3 p-3">
          <h2 id="websites" className={`${h2} scroll-mt-44 sm:scroll-mt-36`}>Websites & domains</h2>
          {c.sites.length ? (
            <Table className={dense}>
              <thead><tr><Th>Website</Th><Th>Template</Th><Th>Status</Th><Th>Updated</Th></tr></thead>
              <tbody>{c.sites.map((s) => (
                <tr key={s.id}>
                  <Td className="font-medium">{s.name}
                    {s.subdomain && <><br /><a className="text-xs text-accent-deep underline" href={`/site/${s.subdomain}`}>/site/{s.subdomain}</a></>}
                    <br /><span className="text-xs text-ink-soft">{[s.category, s.city].filter(Boolean).join(" · ")}</span></Td>
                  <Td>{s.template.name}{s.template.tier === "PAID" ? " (premium)" : ""}</Td>
                  <Td><Badge tone={s.status === "PUBLISHED" ? "active" : "pending"}>{s.status === "PUBLISHED" ? "Published" : "Draft"}</Badge></Td>
                  <Td className="tabular-nums">{fmtDate(s.updatedAt)}</Td>
                </tr>))}
              </tbody>
            </Table>
          ) : <p className={empty}>No website created yet. The client starts it from the builder in their dashboard.</p>}
          {c.domains.length > 0 && (
            <Table className={dense}>
              <thead><tr><Th>Domain</Th><Th>Status</Th><Th>Manage</Th></tr></thead>
              <tbody>{c.domains.map((d) => (
                <tr key={d.id}>
                  <Td><span className="font-mono text-note font-medium">{d.host}</span>
                    <br /><span className="text-ink-soft">{d.kind}{d.provider ? ` · ${d.provider}` : ""}{d.checkNote ? ` · ${d.checkNote}` : ""}</span></Td>
                  <Td><Badge tone={d.status === "ACTIVE" ? "active" : "pending"}>{label(DOMAIN_LABEL, d.status)}</Badge></Td>
                  <Td>
                    {can(role, "domains:edit") && (
                      <div className="flex flex-wrap gap-1.5">
                        {d.status !== "ACTIVE" && (
                          <form action={adminDomainWrapAction}>
                            <input type="hidden" name="id" value={d.id} /><input type="hidden" name="returnTo" value={back} />
                            <button name="action" value="ACTIVE" className={btnGhost}>Activate</button>
                          </form>
                        )}
                        {d.status === "ACTIVE" && d.kind !== "SUBDOMAIN" && (
                          <form action={adminDomainWrapAction}>
                            <input type="hidden" name="id" value={d.id} /><input type="hidden" name="returnTo" value={back} />
                            <ConfirmButton name="action" value="PENDING_DNS" className={btnGhost}
                              message={`Deactivate ${d.host}? The client's website will stop answering on this domain until it is activated again.`}>Deactivate</ConfirmButton>
                          </form>
                        )}
                        {can(role, "domains:delete") && (
                          <form action={adminDomainWrapAction}>
                            <input type="hidden" name="id" value={d.id} /><input type="hidden" name="returnTo" value={back} />
                            <ConfirmButton name="action" value="DELETE" className={btnGhost} message={`Release this domain for ${c.name}? The site stops answering on it.`}>Release domain</ConfirmButton>
                          </form>
                        )}
                      </div>
                    )}
                  </Td>
                </tr>))}
              </tbody>
            </Table>
          )}
        </section>
      )}

      {groups.has("support") && can(role, "support:view") && (
        <section className="panel mt-3 p-3">
          <h2 id="support" className={`${h2} scroll-mt-44 sm:scroll-mt-36`}>Support <span className="text-ink-soft tabular-nums">({c._count.tickets})</span></h2>
          {c._count.tickets > c.tickets.length && <p className="mt-2 text-note text-ink-soft">Showing the latest {c.tickets.length} of {c._count.tickets} tickets.</p>}
          {c.tickets.length ? c.tickets.map((t) => (
            <article key={t.id} className="mt-3 rounded-xl border border-line px-4 py-3">
              <p className="flex flex-wrap items-center gap-2 text-note font-semibold">{t.subject}
                <Badge tone={t.status === "RESOLVED" ? "active" : "pending"}>{t.status}</Badge>
                <span className="ml-auto text-xs font-normal text-ink-faint tabular-nums">{fmtDate(t.createdAt)}</span></p>
              <p className="mt-1.5 text-note whitespace-pre-wrap text-ink-soft">{t.body}</p>
              {t.replies.map((r) => (
                <p key={r.id} className="mt-2 rounded-lg bg-surface-2 px-3 py-2 text-note whitespace-pre-wrap">
                  <MetaLabel className="text-ink-faint">
                    {r.authorRole === "ADMIN" ? "Support team" : "Customer"} · {fmtDate(r.createdAt)}
                  </MetaLabel><br />{r.body}
                </p>
              ))}
              {can(role, "support:edit") && (
                <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-line pt-3">
                  <form action={adminSupportReplyAction} className="flex flex-1 items-end gap-2">
                    <input type="hidden" name="id" value={t.id} /><input type="hidden" name="returnTo" value={back} />
                    <textarea name="body" required maxLength={4000} rows={3} className={inputCls} placeholder="Write a reply…"
                      aria-label={`Reply to ticket: ${t.subject}`} />
                    <button className={`${btnGhost} shrink-0 py-2.5`}>Send reply</button>
                  </form>
                  {t.status !== "RESOLVED" && (
                    <form action={adminResolveTicketWrapAction}>
                      <input type="hidden" name="id" value={t.id} /><input type="hidden" name="returnTo" value={back} />
                      <button className={`${btnGhost} py-2.5`}>Resolve</button>
                    </form>
                  )}
                </div>
              )}
            </article>
          )) : <p className={empty}>No support tickets from this client. <Link href="/admin/support" className="font-semibold text-accent-deep hover:underline">Open support queue</Link></p>}
        </section>
      )}

      {can(role, "leads:view") && (purpose === "sales" || purpose === "account-review") && (
        <section className="panel mt-3 p-3">
          <h2 id="leads" className={`${h2} scroll-mt-44 sm:scroll-mt-36`}>Leads & enquiries <span className="text-ink-soft tabular-nums">({leadsTotal})</span></h2>
          {leadsTotal > leads.length && <p className="mt-2 text-note text-ink-soft">Showing the latest {leads.length} of {leadsTotal} leads.</p>}
          {leads.length ? (
            <Table className={dense}>
              <thead><tr><Th>Lead</Th><Th>Message</Th><Th>Status / assign / notes</Th></tr></thead>
              <tbody>{leads.map((l) => (
                <tr key={l.id}>
                  <Td><span className="font-medium">{l.name}</span> <Badge>{l.interest}</Badge>
                    <br /><span className="text-ink-soft">{l.business} · {fmtDate(l.createdAt)}</span></Td>
                  <Td className="max-w-xs">{l.message}</Td>
                  <Td>
                    {can(role, "leads:edit") ? (
                      <form action={adminLeadAction} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="id" value={l.id} /><input type="hidden" name="returnTo" value={back} />
                        <select name="status" defaultValue={l.status} className={sel} aria-label="Lead status">
                          <option value="NEW">New</option><option value="CONTACTED">Contacted</option>
                          <option value="CONVERTED">Converted</option><option value="LOST">Lost</option>
                        </select>
                        <AssigneeSelect staff={leadStaff} value={l.assignee} className={`${sel} w-44 max-w-full min-h-10`} />
                        <input name="notes" defaultValue={l.notes} placeholder="Notes" className={`${inputCls} w-36 py-1.5 text-note`} />
                        <button className={btnGhost}>Save</button>
                      </form>
                    ) : <span>{l.status}{l.assignee ? ` · ${assigneeLabel(l.assignee)}` : ""}{l.notes ? ` · ${l.notes}` : ""}</span>}
                  </Td>
                </tr>))}
              </tbody>
            </Table>
          ) : <p className={empty}>No enquiry from this client&apos;s email. <Link href="/admin/crm#leads" className="font-semibold text-accent-deep hover:underline">Open leads in CRM</Link></p>}
        </section>
      )}

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        {groups.has("notes") && (
          <section className="panel p-4">
            <h2 id="notes" className={`${h2} scroll-mt-44 sm:scroll-mt-36`}>Team notes <span className="text-ink-soft tabular-nums">({notesTotal})</span></h2>
            {notesTotal > notes.length && <p className="mt-2 text-note text-ink-soft">Showing the latest {notes.length} of {notesTotal} notes.</p>}
            {can(role, "clients:edit") && (
              <form action={adminClientNoteAction} className="mt-3 flex items-end gap-2">
                <input type="hidden" name="clientId" value={c.id} /><input type="hidden" name="returnTo" value={back} />
                <div className="flex-1">
                  <MetaLabel as="label" htmlFor="cp-note" className="block text-ink-soft">Add a note</MetaLabel>
                  <input id="cp-note" name="note" required maxLength={480} className={`${inputCls} mt-1.5 py-1.5 text-note`}
                    placeholder="For example: prefers WhatsApp updates" />
                </div>
                <button className={btnGhost}>Add note</button>
              </form>
            )}
            {notes.length ? (
              <ul className="mt-3 divide-y divide-line">
                {notes.map((n) => (
                  <li key={n.id} className="py-2.5 text-note">
                    {n.detail.slice(c.id.length + 2)}
                    <span className="block text-xs text-ink-faint">{assigneeLabel(n.actor)} · {n.createdAt.toLocaleString("en-IN")}</span>
                  </li>
                ))}
              </ul>
            ) : <p className={empty}>No team notes yet. Notes are append-only and audited.</p>}
          </section>
        )}
        <section className="panel p-4">
          <h2 id="timeline" className={`${h2} scroll-mt-44 sm:scroll-mt-36`}>Timeline</h2>
          {aiAgg && (
            <p className="mt-3 font-mono text-xs text-ink-soft tabular-nums">
              AI usage: {aiAgg._count} calls · {(aiAgg._sum.tokensIn ?? 0) + (aiAgg._sum.tokensOut ?? 0)} tokens ·
              est. cost ₹{((aiAgg._sum.costMicroPaise ?? 0) / 100000).toFixed(2)}
            </p>
          )}
          <ol className="mt-3 space-y-2.5">
            {timeline.map((t, i) => (
              <li key={i} className="flex gap-3 text-note">
                <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
                <span className="flex-1">{t.text}
                  <span className="block text-xs text-ink-faint tabular-nums">{t.at.toLocaleString("en-IN")}</span></span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

import Link from "next/link";
import { ci } from "@/lib/search";
import { CheckCircle2 } from "lucide-react";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { adminSupportReplyAction, adminResolveTicketWrapAction, adminReopenTicketWrapAction, adminTicketTriageAction } from "@/lib/admin-actions";
import { AdminSearch } from "@/components/admin-controls";
import { inputCls, btnGhost, Badge, Notice, MetaLabel } from "@/components/ui";
import { assigneeLabel } from "@/lib/revenue";
import { supportNeedsEscalation, supportWaitingSince } from "@/lib/workflow";
export const metadata = { title: "Support — AgentLuice Admin" };
export const dynamic = "force-dynamic";

export default async function AdminSupport({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const admin = await requirePermission("support:view");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 120);
  // Default view is the working queue (OPEN + REPLIED) so resolved tickets
  // never bury open work; "All" is explicit via ?s=ALL.
  const status = ["OPEN", "REPLIED", "RESOLVED", "ALL"].includes(sp.s) ? sp.s : "ACTIVE";
  const prio = ["HIGH", "MEDIUM", "LOW"].includes(sp.p) ? sp.p : "";
  const where = {
    ...(status === "ACTIVE" ? { status: { in: ["OPEN", "REPLIED"] } } : status === "ALL" ? {} : { status }),
    ...(prio ? { priority: prio } : {}),
    ...(q ? { OR: [{ subject: ci(q) }, { body: ci(q) }, { user: { email: ci(q) } }, { user: { name: ci(q) } }] } : {}),
  };
  const [tickets, totalInFilter, byStatus, staff] = await Promise.all([
    db.supportTicket.findMany({
      where,
      orderBy: { createdAt: "asc" }, // oldest first: the queue is worked in waiting order
      take: 100,
      include: { user: { select: { id: true, name: true, email: true } }, workspace: { select: { title: true } }, replies: { orderBy: { createdAt: "asc" } } },
    }),
    db.supportTicket.count({ where }),
    db.supportTicket.groupBy({ by: ["status"], _count: { status: true } }),
    db.user.findMany({ where: { role: { in: ["OWNER", "ADMIN", "MANAGER", "DELIVERY", "SUPPORT", "SALES", "FINANCE"] }, disabled: false }, select: { name: true, email: true, role: true }, orderBy: { name: "asc" } })
      // Only staff who can actually work a ticket (support:edit) are assignable;
      // the triage action enforces the same rule server-side.
      .then((rows) => rows.filter((u) => can(u.role, "support:edit"))),
  ]);
  const countOf = (s: string) => byStatus.find((r) => r.status === s)?._count.status ?? 0;
  const editable = can(admin.role, "support:edit");
  // Escalation rule (not a customer promise): 1 day without a team
  // reply. Age is derived — no schema needed.
  const now = Date.now();
  const ageH = (d: Date) => Math.max(0, Math.floor((now - d.getTime()) / 3600000));
  // Waiting is measured from the client's latest message when the team
  // has not replied after it — the same rule the escalation sweep uses
  // (1 day, no team reply -> High priority + reminder).
  const waitLabel = (t: (typeof tickets)[number]) => {
    if (t.status === "RESOLVED") return "Resolved";
    const since = supportWaitingSince(t);
    if (!since) return "Replied · waiting for client";
    const h = ageH(since);
    const left = 24 - h;
    return left < 0 ? `${h}h waiting for a reply · escalated` : `${h}h waiting for a reply · ${left}h left`;
  };
  const overdue = tickets.filter((t) => supportNeedsEscalation(t)).length;
  const sorted = [...tickets].sort((a, b) => {
    const rank = (t: (typeof tickets)[number]) => t.status === "RESOLVED" ? 2 : supportWaitingSince(t) ? 0 : 1;
    const pw = (t: (typeof tickets)[number]) => t.priority === "HIGH" ? 0 : t.priority === "LOW" ? 2 : 1;
    return rank(a) - rank(b) || pw(a) - pw(b) || a.createdAt.getTime() - b.createdAt.getTime();
  });
  const chips: [string, string, number][] = [
    ["ACTIVE", "Needs attention", countOf("OPEN") + countOf("REPLIED")],
    ["OPEN", "Open", countOf("OPEN")],
    ["REPLIED", "Replied", countOf("REPLIED")],
    ["RESOLVED", "Resolved", countOf("RESOLVED")],
    ["ALL", "All", byStatus.reduce((a, r) => a + r._count.status, 0)],
  ];
  return (
    <div className="rise min-w-0 max-w-full">
      <div className="mt-2 border-b border-line pb-3">
        <h1 className="display-md">Support</h1>
        <p className="mt-0.5 text-sm text-ink-soft tabular-nums" title="Order: unanswered first, then replied, resolved last; within each group, high priority first, then oldest. Internal rule (not a customer promise): a client message waiting 1 day with no team reply escalates to High priority with a reminder.">{countOf("OPEN") + countOf("REPLIED")} need attention{overdue ? ` · ${overdue} escalated` : ""} · reply within 24h or it escalates</p>
      </div>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-4"><Notice>{sp.notice}</Notice></div>}
      <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
        <AdminSearch action="/admin/support" q={q} placeholder="Subject, message, client…"
          hidden={{ ...(status !== "ACTIVE" ? { s: status } : {}), ...(prio ? { p: prio } : {}) }} />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
          {chips.map(([v, l, n]) => (
            <Link key={v}
              href={`/admin/support?${new URLSearchParams({ ...(v !== "ACTIVE" ? { s: v } : {}), ...(q ? { q } : {}), ...(prio ? { p: prio } : {}) })}`}
              aria-current={status === v ? "true" : undefined}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-1 text-note font-medium ${status === v ? "border-accent bg-accent text-white" : "border-line-strong bg-surface text-ink-soft hover:border-accent hover:text-accent-deep"}`}>
              {l}<span className={`text-micro font-semibold tabular-nums ${status === v ? "text-white/85" : "text-ink-faint"}`}>{n}</span>
            </Link>
          ))}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Filter by priority">
        {[["", "All priorities"], ["HIGH", "High"], ["MEDIUM", "Medium"], ["LOW", "Low"]].map(([v, l]) => (
          <Link key={v || "all"} href={`/admin/support?${new URLSearchParams({ ...(status !== "ACTIVE" ? { s: status } : {}), ...(q ? { q } : {}), ...(v ? { p: v } : {}) })}`}
            aria-current={prio === v ? "true" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border px-3 py-1 text-note font-medium ${prio === v ? "border-accent bg-accent text-white" : "border-line-strong bg-surface text-ink-soft hover:border-accent hover:text-accent-deep"}`}>{l}</Link>
        ))}
      </div>
      <p className="mt-2 text-xs text-ink-faint">
        {totalInFilter > tickets.length && <> Showing {tickets.length} of {totalInFilter} tickets in this filter — oldest first; narrow the search or filter to see the rest. The past-target count above covers the shown tickets only.</>}
      </p>
      <div className="mt-2.5 space-y-2">
        {sorted.map((t) => (
          <article key={t.id} className="panel min-w-0 overflow-hidden">
            <div className="px-3 pt-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h2 className="min-w-0 flex-1 basis-52 break-words text-sm font-semibold">{t.subject}</h2>
                <Badge tone={t.status === "RESOLVED" ? "active" : "pending"}>{t.status}</Badge>
                <Badge tone={t.priority === "HIGH" ? "expired" : t.priority === "LOW" ? "neutral" : "pending"}>{t.priority}</Badge>
                {supportNeedsEscalation(t) && <Badge tone="expired">Escalated · reply today</Badge>}
                <span className={`text-xs font-medium tabular-nums ${waitLabel(t).includes("past") ? "text-danger" : "text-ink-faint"}`}>{waitLabel(t)}</span>
              </div>
              <p className="mt-0.5 truncate text-xs text-ink-faint tabular-nums" title={t.user.email}>
                <Link href={`/admin/clients/${t.user.id}`} className="font-medium text-accent-deep hover:underline">{t.user.name}</Link>
                {" · "}{t.assignee ? `Assigned: ${assigneeLabel(t.assignee)}` : "Unassigned"}{t.workspace ? ` · ${t.workspace.title}` : ""} · {t.createdAt.toLocaleString("en-IN")}{t.replies.length ? ` · ${t.replies.length} ${t.replies.length === 1 ? "reply" : "replies"}` : ""}
              </p>
              <p className="mt-1 line-clamp-2 text-sm leading-snug text-ink-soft">{t.body}</p>
            </div>
            <details className="px-3 pb-1">
              <summary className="flex min-h-11 cursor-pointer items-center text-note font-medium text-accent-deep">{editable ? "Reply / triage" : "Read full conversation"}</summary>
            <div className="pb-2.5">
            <MetaLabel as="p" className="text-ink-faint">Customer</MetaLabel>
            <p className="mt-0.5 break-words text-xs text-ink-faint">{t.user.email}</p>
            <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap">{t.body}</p>
            {t.replies.map((r) => (
              <div key={r.id} className={`mt-2 rounded-xl border px-3 py-2 ${r.authorRole === "ADMIN" ? "border-accent/25 bg-accent-soft/60" : "border-line bg-surface-2"}`}>
                <MetaLabel as="p" className={`${r.authorRole === "ADMIN" ? "text-accent-deep" : "text-ink-faint"}`}>
                  {r.authorRole === "ADMIN" ? "Support team" : "Customer"}
                </MetaLabel>
                <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap">{r.body}</p>
              </div>
            ))}
            {editable && (
              <form action={adminTicketTriageAction} className="mt-2.5 flex flex-wrap items-end gap-2 border-t border-line pt-2.5">
                <input type="hidden" name="id" value={t.id} />
                <input type="hidden" name="returnTo" value="/admin/support" />
                <div>
                  <label htmlFor={`prio-${t.id}`} className="text-xs font-medium text-ink-soft">Priority</label>
                  <select id={`prio-${t.id}`} name="priority" defaultValue={t.priority} className={`${inputCls} mt-1 min-h-11 py-2`}>
                    <option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`asg-${t.id}`} className="text-xs font-medium text-ink-soft">Assignee</label>
                  <select id={`asg-${t.id}`} name="assignee" defaultValue={t.assignee} className={`${inputCls} mt-1 min-h-11 py-2`}>
                    <option value="">Unassigned</option>
                    {t.assignee && !staff.some((u) => u.email === t.assignee) && (
                      <option value={t.assignee}>{assigneeLabel(t.assignee)} (no support access — reassign)</option>
                    )}
                    {staff.map((u) => <option key={u.email} value={u.email}>{u.name} ({u.role})</option>)}
                  </select>
                </div>
                <button className={`${btnGhost} min-h-11 py-2.5`}>Save triage</button>
              </form>
            )}
            {editable && (
              <div className="mt-2.5 flex flex-wrap items-end gap-2 border-t border-line pt-2.5">
                <form action={adminSupportReplyAction} className="flex min-w-0 flex-1 basis-full items-end gap-2 sm:basis-auto">
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="returnTo" value="/admin/support" />
                  <div className="min-w-0 flex-1">
                    <label htmlFor={`admin-reply-${t.id}`} className="sr-only">Reply to ticket: {t.subject}</label>
                    <textarea id={`admin-reply-${t.id}`} name="body" required maxLength={4000} rows={3} className={inputCls} placeholder={t.status === "RESOLVED" ? "Replying reopens the conversation for the customer…" : "Write a reply…"} />
                  </div>
                  <button className={`${btnGhost} min-h-11 shrink-0 py-2.5`}>Send reply</button>
                </form>
                {t.status !== "RESOLVED" ? (
                  <form action={adminResolveTicketWrapAction}>
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="returnTo" value="/admin/support" />
                    <button className={`${btnGhost} min-h-11 py-2.5`}><CheckCircle2 size={14} aria-hidden /> Resolve ticket</button>
                  </form>
                ) : (
                  <form action={adminReopenTicketWrapAction}>
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="returnTo" value="/admin/support" />
                    <button className={`${btnGhost} min-h-11 py-2.5`}>Reopen ticket</button>
                  </form>
                )}
              </div>
            )}
            </div>
            </details>
          </article>
        ))}
        {tickets.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line-strong px-6 py-8 text-center">
            <p className="font-display text-xl font-semibold tracking-tight">No tickets</p>
            <p className="mt-1.5 text-sm text-ink-soft">{q || prio || status !== "ACTIVE" ? "No tickets match this filter." : countOf("RESOLVED") ? "Queue clear — nothing open or replied. Resolved tickets are under the Resolved filter." : "When a customer writes to support, it will appear here."}</p>
          </div>
        )}
      </div>
    </div>
  );
}

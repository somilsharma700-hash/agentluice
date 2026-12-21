import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { label, TASK_LABEL, DELIVERABLE_LABEL, fmtDate } from "@/lib/status";
import { adminTaskAction, adminDeliverableWrapAction } from "@/lib/admin-actions";
import { Badge, Notice, inputCls, btnGhost, Eyebrow, MetaLabel } from "@/components/ui";
import { AdminSearch } from "@/components/admin-controls";
import { ci } from "@/lib/search";
import { partitionByClass, classifyTask, classifyDeliverable, classNote, assigneeLabel } from "@/lib/revenue";
import { AssigneeSelect, loadAssignableStaff } from "@/components/assignee-select";
export const metadata = { title: "Delivery — AgentLuice Admin" };
export const dynamic = "force-dynamic";

const sel = "max-w-full min-w-0 min-h-10 rounded-lg border border-line-strong bg-surface px-2 py-2 text-[13px] font-medium";
const TASK_COLS = ["SETUP", "IN_PROGRESS", "WAITING_CLIENT", "LIVE"] as const;
const DEL_COLS = ["QUEUED", "IN_PROGRESS", "WAITING_APPROVAL", "CHANGES_REQUESTED", "APPROVED", "DELIVERED"] as const;
// Only transitions the backend state machine accepts (adminDeliverableAction):
// APPROVED/CHANGES_REQUESTED are client decisions; DELIVERED only from APPROVED.
const DEL_MOVES: Record<string, [string, string][]> = {
  QUEUED: [["IN_PROGRESS", "Start work"], ["WAITING_APPROVAL", "Send for approval"]],
  IN_PROGRESS: [["QUEUED", "Back to queue"], ["WAITING_APPROVAL", "Send for approval"]],
  WAITING_APPROVAL: [["IN_PROGRESS", "Back to work"]],
  CHANGES_REQUESTED: [["IN_PROGRESS", "Rework"], ["WAITING_APPROVAL", "Resend for approval"]],
  APPROVED: [["DELIVERED", "Mark delivered"]],
  DELIVERED: [],
};

export default async function AdminDelivery({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const admin = await requirePermission("delivery:view");
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().toLowerCase().slice(0, 120);
  // Separate search for the new-deliverable client picker, so finding an
  // older client does not filter the boards (and vice versa).
  const cq = (sp.cq ?? "").trim().slice(0, 120);
  const editable = can(admin.role, "delivery:edit");
  const clientWhere = {
    role: "CLIENT",
    ...(cq ? { OR: [{ name: ci(cq) }, { email: ci(cq) }] } : {}),
  };
  const now = new Date();
  const [tasks, deliverables, clients, taskTotal, delTotal, clientsTotal, clientsMatchTotal,
    taskClassRows, delClassRows] = await Promise.all([
    db.serviceTask.findMany({
      orderBy: { updatedAt: "desc" }, take: 200,
      include: { user: { select: { id: true, name: true, email: true } } },
    }),
    db.serviceDeliverable.findMany({
      orderBy: { updatedAt: "desc" }, take: 200,
      include: { user: { select: { id: true, name: true, email: true } } },
    }),
    db.user.findMany({ where: clientWhere, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, name: true, email: true } }),
    db.serviceTask.count(),
    db.serviceDeliverable.count(),
    db.user.count({ where: { role: "CLIENT" } }),
    db.user.count({ where: clientWhere }),
    // Minimal rows for the one real/demo/test partition (doc 152):
    // the summary headline counts below are REAL only, matching
    // Overview; the boards themselves still show every record.
    db.serviceTask.findMany({ select: { status: true, assignee: true, dueAt: true, user: { select: { email: true } } } }),
    db.serviceDeliverable.findMany({ select: { status: true, title: true, user: { select: { email: true } } } }),
  ]);
  // Assignee dropdown options: staff who can actually work delivery items.
  const staff = editable ? await loadAssignableStaff("delivery:edit") : [];
  const taskParts = partitionByClass(taskClassRows, classifyTask);
  const delParts = partitionByClass(delClassRows, classifyDeliverable);
  const realOpenTasks = taskParts.real.filter((t) => t.status !== "LIVE");
  const openTasks = realOpenTasks.length;
  const overdueTasks = realOpenTasks.filter((t) => t.dueAt && t.dueAt < now).length;
  const unassignedTasks = realOpenTasks.filter((t) => t.assignee === "").length;
  const openDelStatuses = ["QUEUED", "IN_PROGRESS", "CHANGES_REQUESTED"];
  const openDeliverables = delParts.real.filter((d) => openDelStatuses.includes(d.status)).length;
  const openTaskExcl = [...taskParts.demo, ...taskParts.test].filter((t) => t.status !== "LIVE").length;
  const openDelExcl = [...delParts.demo, ...delParts.test].filter((d) => openDelStatuses.includes(d.status)).length;
  const overdue = (d: Date | null, done: boolean) => !!d && !done && d < new Date();
  const match = (text: string) => !q || text.toLowerCase().includes(q);
  const shownTasks = tasks.filter((t) => match(`${t.service} ${t.user.name} ${t.user.email} ${t.assignee} ${t.note}`));
  const shownDeliverables = deliverables.filter((d) => match(`${d.title} ${d.service} ${d.user.name} ${d.user.email}`));

  return (
    <div className="rise min-w-0 max-w-full">
      <div className="mt-2 border-b border-line pb-3">
        <Eyebrow>Admin · Delivery</Eyebrow>
        <h1 className="display-md mt-0.5">Delivery</h1>
        <p className="mt-0.5 max-w-2xl text-sm text-ink-soft">Assign owners and due dates; send deliverables for approval.</p>
      </div>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft tabular-nums" aria-label="Delivery summary">
        <span><strong className="font-semibold text-ink">{openTasks}</strong> open real tasks</span>
        <span><strong className="font-semibold text-brick">{overdueTasks}</strong> overdue (real)</span>
        <span><strong className="font-semibold text-ink">{unassignedTasks}</strong> unassigned (real)</span>
        <span><strong className="font-semibold text-ink">{openDeliverables}</strong> open real deliverables</span>
        <span><strong className="font-semibold text-ink">{delTotal}</strong> deliverables total (all records)</span>
      </p>
      <p className="mt-1 text-xs leading-5 text-ink-soft tabular-nums"
        title={`Summary counts are real records only, matching Overview${(taskParts.demo.length + taskParts.test.length + delParts.demo.length + delParts.test.length) > 0 ? ` — tasks${classNote(taskParts.demo.length, taskParts.test.length, "excluded") || " · none excluded"}, deliverables${classNote(delParts.demo.length, delParts.test.length, "excluded") || " · none excluded"}` : ""}. The boards below show all records, demo/test included, so nothing is hidden from the team.`}>
        Real counts only (matching Overview); boards show all records, demo/test included.
        {(openTaskExcl > 0 || openDelExcl > 0) ? ` Excluded above: ${openTaskExcl} demo/test open tasks, ${openDelExcl} demo/test open deliverables.` : ""}
      </p>

      <div className="mt-3">
        <AdminSearch action="/admin/delivery" q={q} placeholder="Service, client name or email, assignee…"
          hidden={cq ? { cq } : undefined} />
      </div>

      {q && shownTasks.length === 0 && shownDeliverables.length === 0 && (
        <div className="mt-3 rounded-2xl border border-dashed border-line-strong px-6 py-6 text-center">
          <p className="font-display text-lg font-semibold tracking-tight">No delivery work matches “{q}”</p>
          <p className="mt-1 text-sm text-ink-soft">Try a client name, service or assignee — or clear the search to see both boards.</p>
          <Link href="/admin/delivery" className={`${btnGhost} mt-3 inline-flex min-h-10 items-center`}>Clear search</Link>
        </div>
      )}

      <h2 className="mt-4 text-[15px] font-semibold tracking-tight">
        Service tasks <span className="text-ink-soft tabular-nums">(showing {shownTasks.length} of {taskTotal} all records)</span>
      </h2>
      {tasks.length < taskTotal && (
        <p className="mt-0.5 text-xs text-ink-soft">Loaded: latest {tasks.length} of {taskTotal} tasks (all records; column counts = shown); search covers loaded.</p>
      )}
      <div className="mt-2 grid items-start gap-2.5 md:grid-cols-2 xl:grid-cols-4">
        {TASK_COLS.map((col) => {
          const colTasks = shownTasks.filter((t) => t.status === col);
          return (
            <section key={col} aria-label={label(TASK_LABEL, col)} className={`panel min-w-0 overflow-hidden ${colTasks.length === 0 ? "max-md:opacity-70" : ""}`}>
              <MetaLabel as="h3" className="flex items-center justify-between text-ink border-b border-line bg-surface-2/60 px-3 py-2">
                {label(TASK_LABEL, col)}
                <span className="shrink-0 whitespace-nowrap rounded-full bg-accent-soft px-2 py-0.5 text-[11px] text-accent-deep tabular-nums">{colTasks.length}</span>
              </MetaLabel>
              <div className="max-h-[68dvh] space-y-1.5 overflow-y-auto overscroll-contain p-1.5 md:max-h-[max(16rem,calc(100dvh-20rem))]">
                {colTasks.map((t) => (
                  <article key={t.id} className="min-w-0 rounded-xl border border-line bg-surface px-2.5 py-2">
                    <p className="truncate text-sm font-semibold capitalize" title={t.service}>{t.service}</p>
                    <p className="mt-0.5 truncate text-[13px] text-ink-soft" title={t.user.email}>
                      <Link href={`/admin/clients/${t.user.id}`} className="font-medium text-accent-deep hover:underline">{t.user.name}</Link>
                      {t.dueAt && <span className={overdue(t.dueAt, col === "LIVE") ? "font-semibold text-brick" : ""}>
                        {" · Due "}{fmtDate(t.dueAt)}{overdue(t.dueAt, col === "LIVE") ? " · overdue" : ""}</span>}
                      <span>{" · "}{t.assignee ? `Owner: ${assigneeLabel(t.assignee)}` : "Unassigned"}{" · "}{t.deliveryMode.replaceAll("_", " ").toLowerCase()}</span>
                    </p>
                    {editable && (
                      <details className="mt-1 border-t border-line">
                        <summary className="flex min-h-10 cursor-pointer items-center text-[13px] font-medium text-accent-deep">Update task</summary>
                        <p className="truncate text-xs text-ink-faint" title={t.user.email}>{t.user.email}</p>
                      <form action={adminTaskAction} className="mt-2 space-y-2">
                        <input type="hidden" name="id" value={t.id} />
                        <input type="hidden" name="returnTo" value="/admin/delivery" />
                        <div className="flex flex-wrap gap-1.5">
                          <select name="status" defaultValue={t.status} className={sel} aria-label="Move task to">
                            {TASK_COLS.map((s) => <option key={s} value={s}>{label(TASK_LABEL, s)}</option>)}
                          </select>
                          <AssigneeSelect staff={staff} value={t.assignee}
                            className={`${sel} max-w-full w-40`} />
                          <input name="dueAt" type="date" defaultValue={t.dueAt ? t.dueAt.toISOString().slice(0, 10) : ""}
                            className={`${inputCls} max-w-full w-36 min-h-10 py-2 text-[13px]`} aria-label="Due date" />
                        </div>
                        <select name="deliveryMode" defaultValue={t.deliveryMode} className={sel} aria-label="Who delivers this service">
                          <option value="TEAM">Our team delivers</option><option value="OWNER">Owner delivers</option>
                          <option value="PARTNER">Partner delivers</option><option value="SELF_SERVE">Client self-serve</option>
                        </select>
                        <input name="note" defaultValue={t.note} className={`${inputCls} min-h-10 py-2 text-[13px]`}
                          aria-label="Note the client sees" />
                        <button className={`${btnGhost} min-h-10 whitespace-nowrap`}>Save & move</button>
                      </form>
                      </details>
                    )}
                  </article>
                ))}
                {colTasks.length === 0 && <p className="px-1 py-1.5 text-center text-[13px] text-ink-faint">{q ? "No matches in this stage." : "Nothing in this stage."}</p>}
              </div>
            </section>
          );
        })}
      </div>

      <h2 className="mt-4 text-[15px] font-semibold tracking-tight">
        Deliverables for client approval <span className="text-ink-soft tabular-nums">(showing {shownDeliverables.length} of {delTotal} all records)</span>
      </h2>
      {deliverables.length < delTotal && (
        <p className="mt-0.5 text-xs text-ink-soft">Loaded: latest {deliverables.length} of {delTotal} deliverables (all records; column counts = shown); search covers loaded.</p>
      )}
      {editable && (
        <form method="get" action="/admin/delivery" className="mt-2 flex min-w-0 max-w-lg items-end gap-2" role="search">
          {q && <input type="hidden" name="q" value={q} />}
          <div className="min-w-0 flex-1">
            <MetaLabel as="label" htmlFor="del-client-search" className="block text-ink-soft">Find client for a new deliverable</MetaLabel>
            <input id="del-client-search" name="cq" defaultValue={cq} maxLength={120} autoComplete="off"
              placeholder="Client name or email…" className={`${inputCls} mt-1 min-h-10 py-2`} />
          </div>
          <button className={`${btnGhost} min-h-10 shrink-0 py-2`}>Search clients</button>
          {cq && <Link href={`/admin/delivery${q ? `?q=${encodeURIComponent(q)}` : ""}`} className={`${btnGhost} inline-flex min-h-10 shrink-0 items-center py-2`}>Clear</Link>}
        </form>
      )}
      {editable && (
        <details open={!!cq} className="panel mt-2 min-w-0">
          <summary className="flex min-h-11 cursor-pointer items-center px-3 text-sm font-semibold text-accent-deep">New deliverable</summary>
        <form action={adminDeliverableWrapAction} className="flex min-w-0 flex-wrap items-end gap-2 px-3 pb-3 pt-1">
          <input type="hidden" name="returnTo" value="/admin/delivery" />
          <div className="min-w-0 flex-1 basis-64">
            <MetaLabel as="label" htmlFor="del-client" className="block text-ink-soft">Client</MetaLabel>
            <select id="del-client" name="userId" className={`${sel} mt-1 w-full`} required>
              <option value="">Choose client</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}
            </select>
            <p className="mt-1 text-xs text-ink-soft">
              {cq
                ? `Showing ${clients.length} of ${clientsMatchTotal} clients matching “${cq}” (all records).`
                : clientsTotal > clients.length
                  ? `Showing the ${clients.length} newest of ${clientsTotal} clients (all records, demo/test included) — search above to find an older client.`
                  : `${clientsTotal} client${clientsTotal === 1 ? "" : "s"} in total (all records, demo/test included).`}
            </p>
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
            <input id="del-title" name="title" required placeholder="For example: 12 social posts for January" className={`${inputCls} mt-1 min-h-10 py-2 text-[13px]`} />
          </div>
          <div>
            <MetaLabel as="label" htmlFor="del-assignee" className="block text-ink-soft">Assignee</MetaLabel>
            <AssigneeSelect staff={staff} id="del-assignee" className={`${sel} mt-1.5 w-44 max-w-full`} />
          </div>
          <div>
            <MetaLabel as="label" htmlFor="del-due" className="block text-ink-soft">Due</MetaLabel>
            <input id="del-due" name="dueAt" type="date" className={`${inputCls} mt-1.5 w-36 min-h-10 py-2 text-[13px]`} />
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
            <input id="del-preview" name="previewUrl" type="url" placeholder="https://…" className={`${inputCls} mt-1 min-h-10 py-2 text-[13px]`} />
          </div>
          <button className={`${btnGhost} min-h-10`}>Add deliverable</button>
        </form>
        </details>
      )}
      <div className="mt-2.5 grid items-start gap-2.5 md:grid-cols-2 xl:grid-cols-3">
        {DEL_COLS.map((col) => {
          const colItems = shownDeliverables.filter((d) => d.status === col);
          return (
            <section key={col} aria-label={label(DELIVERABLE_LABEL, col)} className="panel min-w-0 overflow-hidden">
              <MetaLabel as="h3" className="flex items-center justify-between text-ink border-b border-line bg-surface-2/60 px-3 py-2">
                {label(DELIVERABLE_LABEL, col)}
                <span className="shrink-0 whitespace-nowrap rounded-full bg-accent-soft px-2 py-0.5 text-[11px] text-accent-deep tabular-nums">{colItems.length}</span>
              </MetaLabel>
              <div className="max-h-[68dvh] space-y-1.5 overflow-y-auto overscroll-contain p-1.5 xl:max-h-[max(16rem,calc(100dvh-14rem))]">
                {colItems.map((d) => (
                  <article key={d.id} className="min-w-0 rounded-xl border border-line bg-surface px-2.5 py-2">
                    <p className="truncate text-sm font-semibold" title={d.title}>{d.title}</p>
                    <p className="mt-0.5 truncate text-[13px] text-ink-soft" title={d.user.email}>
                      <Link href={`/admin/clients/${d.user.id}`} className="font-medium text-accent-deep hover:underline">{d.user.name}</Link>
                      {" · "}{d.service} · {fmtDate(d.createdAt)}
                      {d.dueAt && <span className={overdue(d.dueAt, col === "DELIVERED") ? "font-semibold text-brick" : ""}>
                        {" · Due "}{fmtDate(d.dueAt)}{overdue(d.dueAt, col === "DELIVERED") ? " · overdue" : ""}</span>}
                      <span>{" · "}{d.assignee ? `Owner: ${assigneeLabel(d.assignee)}` : "Unassigned"}</span>
                    </p>
                    {d.note && <p className="mt-1 line-clamp-2 text-[13px] text-ink-soft" title={d.note}>{d.note}</p>}
                    {d.previewUrl && <p><a href={d.previewUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center text-[13px] font-semibold text-accent-deep underline underline-offset-2">Preview link</a></p>}
                    {d.clientNote && <p className="mt-1 line-clamp-2 rounded-lg bg-surface-2 px-2.5 py-1.5 text-[13px]" title={d.clientNote}>Client: “{d.clientNote}”</p>}
                    {editable && DEL_MOVES[col].length > 0 && (
                      <details className="mt-1 border-t border-line">
                        <summary className="flex min-h-10 cursor-pointer items-center text-[13px] font-medium text-accent-deep">Update deliverable</summary>
                        <p className="truncate text-xs text-ink-faint" title={d.user.email}>{d.user.email}</p>
                      <form action={adminDeliverableWrapAction} className="mt-2 space-y-2">
                        <input type="hidden" name="id" value={d.id} />
                        <input type="hidden" name="returnTo" value="/admin/delivery" />
                        <div className="flex flex-wrap gap-1.5">
                          <select name="status" defaultValue={col} className={sel} aria-label="Move deliverable to"><option value={col}>Keep: {label(DELIVERABLE_LABEL, col)}</option>
                            {DEL_MOVES[col].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                          </select>
                          <AssigneeSelect staff={staff} value={d.assignee}
                            className={`${sel} max-w-full w-40`} />
                          <input name="dueAt" type="date" defaultValue={d.dueAt ? d.dueAt.toISOString().slice(0, 10) : ""}
                            className={`${inputCls} max-w-full w-36 min-h-10 py-2 text-[13px]`} aria-label="Due date" />
                        </div>
                        <input name="title" defaultValue={d.title} className={`${inputCls} min-h-10 py-2 text-[13px]`} aria-label="Deliverable title" />
                        <input name="note" defaultValue={d.note} placeholder="Note the client sees"
                          className={`${inputCls} min-h-10 py-2 text-[13px]`} aria-label="Note the client sees" />
                        <input name="previewUrl" type="url" defaultValue={d.previewUrl} placeholder="Preview link https://… (client opens before approving)"
                          className={`${inputCls} min-h-10 py-2 text-[13px]`} aria-label="Preview link the client opens before approving" />
                        <button className={`${btnGhost} min-h-10 whitespace-nowrap`}>Save & move</button>
                      </form>
                      </details>
                    )}
                    {col === "WAITING_APPROVAL" && <p className="mt-1"><Badge tone="pending">Waiting on the client</Badge></p>}
                  </article>
                ))}
                {colItems.length === 0 && <p className="px-1 py-1.5 text-center text-[13px] text-ink-faint">{q ? "No matches in this stage." : "Nothing in this stage."}</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

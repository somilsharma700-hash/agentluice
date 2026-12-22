import { db } from "@/lib/db";
import { ci } from "@/lib/search";
import { requirePermission } from "@/lib/auth";
import { PAGE_SIZE, parsePage } from "@/lib/admin-metrics";
import Link from "next/link";
import { Search } from "lucide-react";
import { AdminPagination } from "@/components/admin-controls";
import { Table, Th, Td, btnGhost, inputCls } from "@/components/ui";
import { adminRequeueJobAction } from "@/lib/pdf-actions";
import { assigneeLabel } from "@/lib/revenue";
export const metadata = { title: "Audit log — AgentLuice Admin" };

export default async function AdminAudit({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const admin = await requirePermission("audit:view");
  const { can } = await import("@/lib/rbac");
  const canRequeue = can(admin.role, "audit:approve"); // Owner/Admin only
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 120);
  const actionFilter = (sp.action ?? "").trim().slice(0, 120);
  const actorFilter = (sp.actor ?? "").trim().slice(0, 200);
  const page = parsePage(sp);
  // Search text + exact action/actor dropdowns, all server-side via GET.
  const where = {
    AND: [
      ...(q ? [{ OR: [{ actor: ci(q) }, { action: ci(q) }, { detail: ci(q) }] }] : []),
      ...(actionFilter ? [{ action: actionFilter }] : []),
      ...(actorFilter ? [{ actor: actorFilter }] : []),
    ],
  };
  const [actionOptions, actorOptions] = await Promise.all([
    db.auditLog.findMany({ distinct: ["action"], orderBy: { action: "asc" }, take: 100, select: { action: true } }).catch(() => []),
    db.auditLog.findMany({ distinct: ["actor"], orderBy: { actor: "asc" }, take: 100, select: { actor: true } }).catch(() => []),
  ]);
  const hasFilters = Boolean(q || actionFilter || actorFilter);
  const deadJobs = await db.job.findMany({
    where: { status: "DEAD" }, orderBy: { updatedAt: "desc" }, take: 20,
    select: { id: true, kind: true, attempts: true, lastError: true, updatedAt: true },
  }).catch(() => []);
  const deadTotal = await db.job.count({ where: { status: "DEAD" } }).catch(() => deadJobs.length);
  const [parkedJobs, queuedJobs] = await Promise.all([
    db.job.count({ where: { status: "QUEUED", result: { startsWith: "park:" } } }).catch(() => 0),
    db.job.count({ where: { status: "QUEUED", NOT: { result: { startsWith: "park:" } } } }).catch(() => 0),
  ]);
  const [total, logs] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({
      where, orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
    }),
  ]);
  return (
    <div className="rise">
      <div className="mt-1 border-b border-line pb-2">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="display-md">Audit Logs</h1>
          <p className="min-w-0 truncate text-note text-ink-soft">Newest team actions first.</p>
        </div>
      </div>
      {(parkedJobs > 0 || queuedJobs > 0) && (
        <section className="panel mt-2.5 p-3">
          <h2 className="text-sm font-semibold">Background jobs waiting ({parkedJobs + queuedJobs})</h2>
          <p className="mt-0.5 text-note leading-snug text-ink-soft">
            {parkedJobs > 0 && <>{parkedJobs} parked because the email/AI provider is not connected yet — kept safely, sent when it connects, stale email expires after 72 hours. </>}
            {queuedJobs > 0 && <>{queuedJobs} queued to run on the next cron or action.</>}
          </p>
        </section>
      )}
      {deadTotal > 0 && (
        <section className="panel mt-2.5 p-3">
          <h2 className="text-sm font-semibold">Failed background jobs ({deadTotal})</h2>
          <p className="mt-0.5 text-note text-ink-soft">These emails or AI jobs failed after all retries. Fix the cause, then requeue.{deadTotal > deadJobs.length ? ` Showing the latest ${deadJobs.length} of ${deadTotal}.` : ""}</p>
          <ul className="mt-1.5 divide-y divide-line text-note">
            {deadJobs.map((j) => (
              <li key={j.id} className="flex flex-wrap items-center gap-2 py-1.5">
                <span className="font-mono text-xs font-semibold">{j.kind}</span>
                <span className="min-w-0 flex-1 truncate text-ink-soft">{j.lastError || "Unknown error"} · {j.attempts} attempts</span>
                {canRequeue ? (
                  <form action={adminRequeueJobAction}>
                    <input type="hidden" name="id" value={j.id} />
                    <button type="submit" className="inline-flex min-h-10 items-center px-1 font-semibold text-accent-deep underline underline-offset-4">Requeue</button>
                  </form>
                ) : <span className="text-xs text-ink-faint">Owner/Admin requeues</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <form method="get" action="/admin/audit" role="search" className="mt-3 flex flex-wrap items-end gap-2.5">
        <div className="min-w-52 flex-1 sm:max-w-xs">
          <label htmlFor="audit-q" className="block text-micro font-semibold tracking-[0.08em] text-ink-faint uppercase">Search</label>
          <div className="relative mt-1.5">
            <Search size={15} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-faint" />
            <input id="audit-q" name="q" type="search" enterKeyHint="search" defaultValue={q} maxLength={120} autoComplete="off"
              placeholder="Actor, action or detail…" className={`${inputCls} py-2 pr-3 pl-9 text-note`} />
          </div>
        </div>
        <div className="w-52 max-w-full">
          <label htmlFor="audit-action" className="block text-micro font-semibold tracking-[0.08em] text-ink-faint uppercase">Action</label>
          <select id="audit-action" name="action" defaultValue={actionFilter} className={`${inputCls} mt-1.5 px-3 py-2 text-note`}>
            <option value="">All actions</option>
            {actionOptions.map((o: { action: string }) => (
              <option key={o.action} value={o.action}>{o.action.replaceAll("-", " ").replaceAll("_", " ")}</option>
            ))}
            {actionFilter && !actionOptions.some((o: { action: string }) => o.action === actionFilter) && (
              <option value={actionFilter}>{actionFilter.replaceAll("-", " ").replaceAll("_", " ")}</option>
            )}
          </select>
        </div>
        <div className="w-52 max-w-full">
          <label htmlFor="audit-actor" className="block text-micro font-semibold tracking-[0.08em] text-ink-faint uppercase">Actor</label>
          <select id="audit-actor" name="actor" defaultValue={actorFilter} className={`${inputCls} mt-1.5 px-3 py-2 text-note`}>
            <option value="">All actors</option>
            {actorOptions.map((o: { actor: string }) => (
              <option key={o.actor} value={o.actor}>{assigneeLabel(o.actor) || o.actor}</option>
            ))}
            {actorFilter && !actorOptions.some((o: { actor: string }) => o.actor === actorFilter) && (
              <option value={actorFilter}>{assigneeLabel(actorFilter) || actorFilter}</option>
            )}
          </select>
        </div>
        <button className={`${btnGhost} shrink-0 px-4 py-2`}>Filter</button>
        {hasFilters && <Link href="/admin/audit" className={`${btnGhost} shrink-0 px-4 py-2`}>Clear</Link>}
      </form>
      <section className="panel mt-3 overflow-hidden px-3 py-1">
        <Table className="min-w-[720px] text-note [&_td]:py-2 [&_td]:pr-4 [&_th]:py-2 [&_th]:pr-4">
          <thead>
            <tr><Th className="w-36 whitespace-nowrap">Time (IST)</Th><Th className="w-48">Actor</Th><Th className="w-52 whitespace-nowrap">Action</Th><Th className="pr-0">Detail</Th></tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="transition-colors hover:bg-surface-2">
                <Td className="font-mono text-xs whitespace-nowrap text-ink-soft tabular-nums">{l.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</Td>
                <Td className="max-w-44 truncate font-medium" title={l.actor}>{assigneeLabel(l.actor) || l.actor}</Td>
                <Td className="text-note font-semibold whitespace-nowrap">{l.action.replaceAll("-", " ").replaceAll("_", " ")}</Td>
                <Td className="max-w-md truncate text-ink-soft" title={l.detail}>{l.detail}</Td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr><Td colSpan={4} className="py-6 text-center text-ink-soft">
                No audit entries match{hasFilters ? " these filters" : ""}.
                {hasFilters && <Link href="/admin/audit" className="mt-1 block font-semibold text-accent-deep hover:underline">Clear filters</Link>}
              </Td></tr>
            )}
          </tbody>
        </Table>
        <AdminPagination base="/admin/audit" q={q} page={page} total={total} pageSize={PAGE_SIZE}
          extra={{ ...(actionFilter ? { action: actionFilter } : {}), ...(actorFilter ? { actor: actorFilter } : {}) }} />
      </section>
    </div>
  );
}

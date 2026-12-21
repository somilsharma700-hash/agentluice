import { db } from "@/lib/db";
import { ci } from "@/lib/search";
import { requirePermission } from "@/lib/auth";
import { PAGE_SIZE, parsePage } from "@/lib/admin-metrics";
import { AdminSearch, AdminPagination } from "@/components/admin-controls";
import { Table, Th, Td, Eyebrow } from "@/components/ui";
import { adminRequeueJobAction } from "@/lib/pdf-actions";
import { assigneeLabel } from "@/lib/revenue";
export const metadata = { title: "Audit log — AgentLuice Admin" };

export default async function AdminAudit({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const admin = await requirePermission("audit:view");
  const { can } = await import("@/lib/rbac");
  const canRequeue = can(admin.role, "audit:approve"); // Owner/Admin only
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 120);
  const page = parsePage(sp);
  const where = q
    ? { OR: [{ actor: ci(q) }, { action: ci(q) }, { detail: ci(q) }] }
    : {};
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
        <Eyebrow>Admin · Audit</Eyebrow>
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
      <div className="mt-2.5">
        <AdminSearch action="/admin/audit" q={q} placeholder="Actor, action, or detail…" />
      </div>
      <section className="panel mt-2.5 overflow-hidden px-3 py-1">
        <Table className="text-note [&_td]:py-1 [&_td]:pr-3 [&_th]:py-1 [&_th]:pr-3">
          <thead>
            <tr><Th>Time (IST)</Th><Th>Actor</Th><Th>Action</Th><Th>Detail</Th></tr>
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
              <tr><Td colSpan={4} className="py-5 text-center text-ink-soft">No audit entries match{q ? ` “${q}”` : ""}.</Td></tr>
            )}
          </tbody>
        </Table>
        <AdminPagination base="/admin/audit" q={q} page={page} total={total} pageSize={PAGE_SIZE} />
      </section>
    </div>
  );
}

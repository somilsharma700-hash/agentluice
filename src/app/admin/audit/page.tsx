import { db } from "@/lib/db";
import { ci } from "@/lib/search";
import { requirePermission } from "@/lib/auth";
import { PAGE_SIZE, parsePage } from "@/lib/admin-metrics";
import { AdminSearch, AdminPagination } from "@/components/admin-controls";
import { Table, Th, Td, Eyebrow } from "@/components/ui";
import { adminRequeueJobAction } from "@/lib/pdf-actions";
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
      <div className="mt-2 border-b border-line pb-3">
        <Eyebrow>Admin · Audit</Eyebrow>
        <h1 className="display-md mt-0.5">Audit Logs</h1>
        <p className="mt-0.5 max-w-2xl text-sm text-ink-soft">
Newest team actions first.
        </p>
      </div>
      {(parkedJobs > 0 || queuedJobs > 0) && (
        <section className="panel mt-3 p-3">
          <h2 className="text-base font-semibold">Background jobs waiting ({parkedJobs + queuedJobs})</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            {parkedJobs > 0 && <>{parkedJobs} parked because the email/AI provider is not connected yet — kept safely, sent when it connects, stale email expires after 72 hours. </>}
            {queuedJobs > 0 && <>{queuedJobs} queued to run on the next cron or action.</>}
          </p>
        </section>
      )}
      {deadJobs.length > 0 && (
        <section className="panel mt-3 p-3">
          <h2 className="text-base font-semibold">Failed background jobs ({deadJobs.length})</h2>
          <p className="mt-1 text-sm text-ink-soft">These emails or AI jobs failed after all retries. Fix the cause, then requeue.</p>
          <ul className="mt-3 divide-y divide-line text-sm">
            {deadJobs.map((j) => (
              <li key={j.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className="font-mono text-xs font-semibold">{j.kind}</span>
                <span className="min-w-0 flex-1 truncate text-ink-soft">{j.lastError || "Unknown error"} · {j.attempts} attempts</span>
                {canRequeue ? (
                  <form action={adminRequeueJobAction}>
                    <input type="hidden" name="id" value={j.id} />
                    <button type="submit" className="inline-flex min-h-11 items-center px-1 font-semibold text-accent-deep underline underline-offset-4">Requeue</button>
                  </form>
                ) : <span className="text-xs text-ink-faint">Owner/Admin requeues</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="mt-3">
        <AdminSearch action="/admin/audit" q={q} placeholder="Actor, action, or detail…" />
      </div>
      <section className="panel mt-3 overflow-hidden px-4 py-1.5">
        <Table className="text-[13px] [&_td]:py-1.5 [&_th]:py-1.5">
          <thead>
            <tr><Th>Time (IST)</Th><Th>Actor</Th><Th>Action</Th><Th>Detail</Th></tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="transition-colors hover:bg-surface-2">
                <Td className="font-mono text-xs whitespace-nowrap text-ink-soft tabular-nums">{l.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</Td>
                <Td className="max-w-56 truncate font-medium" title={l.actor}>{l.actor}</Td>
                <Td className="text-[13px] font-semibold whitespace-nowrap">{l.action.replaceAll("-", " ").replaceAll("_", " ")}</Td>
                <Td className="max-w-md truncate text-ink-soft" title={l.detail}>{l.detail}</Td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr><Td colSpan={4} className="py-8 text-center text-ink-soft">No audit entries match{q ? ` “${q}”` : ""}.</Td></tr>
            )}
          </tbody>
        </Table>
        <AdminPagination base="/admin/audit" q={q} page={page} total={total} pageSize={PAGE_SIZE} />
      </section>
    </div>
  );
}

import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PAGE_SIZE, parsePage } from "@/lib/admin-metrics";
import { AdminSearch, AdminPagination } from "@/components/admin-controls";
import { Card, Table, Th, Td } from "@/components/ui";

export default async function AdminAudit({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 120);
  const page = parsePage(sp);
  const where = q
    ? { OR: [{ actor: { contains: q } }, { action: { contains: q } }, { detail: { contains: q } }] }
    : {};
  const [total, logs] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({
      where, orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
    }),
  ]);
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-medium tracking-tight">Audit log</h1>
      <p className="mt-1.5 max-w-2xl leading-relaxed text-ink-soft">
        Config changes, content access, and other operator actions — newest first. If an
        admin viewed customer content, the purpose is recorded here.
      </p>
      <div className="mt-5">
        <AdminSearch action="/admin/audit" q={q} placeholder="Actor, action, or detail…" />
      </div>
      <Card className="mt-4 p-5">
        <Table>
          <thead>
            <tr><Th>Time</Th><Th>Actor</Th><Th>Action</Th><Th>Detail</Th></tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <Td className="font-mono text-xs whitespace-nowrap">{l.createdAt.toLocaleString("en-IN")}</Td>
                <Td>{l.actor}</Td>
                <Td className="font-mono text-xs font-semibold">{l.action}</Td>
                <Td className="text-ink-soft">{l.detail}</Td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr><Td colSpan={4} className="text-ink-soft">No audit entries match{q ? ` “${q}”` : ""}.</Td></tr>
            )}
          </tbody>
        </Table>
        <AdminPagination base="/admin/audit" q={q} page={page} total={total} pageSize={PAGE_SIZE} />
      </Card>
    </div>
  );
}

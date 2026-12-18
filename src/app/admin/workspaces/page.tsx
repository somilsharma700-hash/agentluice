import { Eye } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { adminViewWorkspaceAction } from "@/lib/actions";
import { PAGE_SIZE, parsePage, rupees } from "@/lib/admin-metrics";
import { AdminSearch, AdminPagination } from "@/components/admin-controls";
import { Notice, inputCls, btnGhost, Card, Badge } from "@/components/ui";

export default async function AdminWorkspaces({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 120);
  const page = parsePage(sp);
  const where = q
    ? { OR: [{ title: { contains: q } }, { owner: { email: { contains: q } } }, { owner: { name: { contains: q } } }] }
    : {};
  const [total, workspaces] = await Promise.all([
    db.workspace.count({ where }),
    db.workspace.findMany({
      where, orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      include: {
        owner: { select: { name: true, email: true } },
        brief: { select: { version: true } },
        _count: { select: { messages: true, facts: true } },
      },
    }),
  ]);
  const aiByWs = workspaces.length
    ? await db.aiCallLog.groupBy({
        by: ["workspaceId"],
        where: { workspaceId: { in: workspaces.map((w) => w.id) } },
        _count: true, _sum: { tokensIn: true, tokensOut: true, costMicroPaise: true },
      })
    : [];
  const aiMap = new Map(aiByWs.map((a) => [a.workspaceId, a]));
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-medium tracking-tight">Workspaces</h1>
      <p className="mt-1.5 max-w-2xl leading-relaxed text-ink-soft">
        Metadata only — owner, message count, brief version, and estimated AI cost.
        To view a customer&apos;s conversation you must record a purpose first; that
        creates a short-lived (15-minute) access grant and writes the audit-log row
        before any content opens.
      </p>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
      <div className="mt-5">
        <AdminSearch action="/admin/workspaces" q={q} placeholder="Workspace title, owner name or email…" />
      </div>
      <div className="mt-4 space-y-3">
        {workspaces.map((ws) => {
          const ai = aiMap.get(ws.id);
          return (
            <Card key={ws.id} className="p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">{ws.title}</p>
                <Badge>{ws.status}</Badge>
                {ws.brief
                  ? <Badge tone="verified">Brief v{ws.brief.version}</Badge>
                  : <Badge tone="unknown">No brief yet</Badge>}
              </div>
              <p className="mt-0.5 text-sm text-ink-soft">
                {ws.owner.name} · {ws.owner.email} · {ws._count.messages} messages · {ws._count.facts} facts ·
                {" "}{ai?._count ?? 0} AI calls · {(ai?._sum.tokensIn ?? 0) + (ai?._sum.tokensOut ?? 0)} tokens ·
                {" "}estimated cost ≈{rupees(ai?._sum.costMicroPaise ?? 0)} · updated {ws.updatedAt.toLocaleDateString("en-IN")}
              </p>
              <form action={adminViewWorkspaceAction} className="mt-3 flex items-end gap-2">
                <input type="hidden" name="id" value={ws.id} />
                <div className="flex-1">
                  <label htmlFor={`purpose-${ws.id}`} className="sr-only">Purpose for viewing content of {ws.title}</label>
                  <input id={`purpose-${ws.id}`} name="purpose" required className={inputCls} placeholder="Purpose for viewing this content (recorded in the audit log)" />
                </div>
                <button className={`${btnGhost} shrink-0 py-2.5`}><Eye size={14} aria-hidden /> View content</button>
              </form>
            </Card>
          );
        })}
        {workspaces.length === 0 && (
          <p className="text-ink-soft">No workspaces match{q ? ` “${q}”` : ""}.</p>
        )}
      </div>
      <AdminPagination base="/admin/workspaces" q={q} page={page} total={total} pageSize={PAGE_SIZE} />
    </div>
  );
}

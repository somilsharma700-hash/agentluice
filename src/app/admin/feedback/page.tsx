import { MessageSquare } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PAGE_SIZE, parsePage } from "@/lib/admin-metrics";
import { AdminSearch, AdminPagination } from "@/components/admin-controls";
import { Card, Badge, Table, Th, Td } from "@/components/ui";

export default async function AdminFeedback({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 120);
  const page = parsePage(sp);
  const where = q
    ? {
        OR: [
          { note: { contains: q } },
          { targetType: { contains: q } },
          { rating: { contains: q } },
          { user: { email: { contains: q } } },
          { workspace: { title: { contains: q } } },
        ],
      }
    : {};
  const [total, helpful, items] = await Promise.all([
    db.feedback.count({ where }),
    db.feedback.count({ where: { rating: "helpful" } }),
    db.feedback.findMany({
      where, orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      include: {
        user: { select: { name: true, email: true } },
        workspace: { select: { title: true } },
      },
    }),
  ]);
  const all = await db.feedback.count();
  return (
    <div>
      <h1 className="mt-6 flex items-center gap-2.5 font-display text-3xl font-medium tracking-tight">
        <MessageSquare size={26} className="text-accent" aria-hidden /> Feedback
      </h1>
      <p className="mt-1.5 max-w-2xl leading-relaxed text-ink-soft">
        What users said about the consultant and the brief — {helpful} helpful out of {all} total.
        Notes are shown exactly as written.
      </p>
      <div className="mt-5">
        <AdminSearch action="/admin/feedback" q={q} placeholder="Note, user email, workspace, consultant/brief…" />
      </div>
      <Card className="mt-4 p-5">
        <Table>
          <thead>
            <tr><Th>When</Th><Th>User</Th><Th>Workspace</Th><Th>About</Th><Th>Rating</Th><Th>Note</Th></tr>
          </thead>
          <tbody>
            {items.map((f) => (
              <tr key={f.id}>
                <Td className="font-mono text-xs whitespace-nowrap">{f.createdAt.toLocaleString("en-IN")}</Td>
                <Td>
                  <p className="font-semibold">{f.user.name}</p>
                  <p className="text-xs text-ink-soft">{f.user.email}</p>
                </Td>
                <Td>{f.workspace?.title ?? <span className="text-ink-soft">—</span>}</Td>
                <Td><Badge>{f.targetType}</Badge></Td>
                <Td>
                  <Badge tone={f.rating === "helpful" ? "verified" : "unknown"}>
                    {f.rating === "helpful" ? "Helpful" : "Not helpful"}
                  </Badge>
                </Td>
                <Td className="max-w-sm whitespace-pre-wrap text-ink-soft">{f.note || "—"}</Td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><Td colSpan={6} className="text-ink-soft">No feedback{q ? ` matches “${q}”` : " yet"}.</Td></tr>
            )}
          </tbody>
        </Table>
        <AdminPagination base="/admin/feedback" q={q} page={page} total={total} pageSize={PAGE_SIZE} />
      </Card>
    </div>
  );
}

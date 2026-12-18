import { CheckCircle2 } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { replyTicketAction, resolveTicketAction } from "@/lib/actions";
import { inputCls, btnGhost, Card, Badge } from "@/components/ui";

export default async function AdminSupport() {
  await requireAdmin();
  const tickets = await db.supportTicket.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
    include: { user: { select: { email: true } }, workspace: { select: { title: true } }, replies: { orderBy: { createdAt: "asc" } } },
  });
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-medium tracking-tight">Support queue</h1>
      <p className="mt-1.5 text-ink-soft">Open tickets first (latest 100 shown). Tickets are visible to the support team so we can reply; replies appear in the customer&apos;s dashboard.</p>
      <div className="mt-5 space-y-4">
        {tickets.map((t) => (
          <Card key={t.id} className="p-5">
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              {t.subject}
              <Badge tone={t.status === "RESOLVED" ? "verified" : "inferred"}>{t.status}</Badge>
            </p>
            <p className="mt-0.5 text-sm text-ink-soft">
              {t.user.email}{t.workspace ? ` · ${t.workspace.title}` : ""} · {t.createdAt.toLocaleString("en-IN")}
            </p>
            <p className="mt-2.5 text-sm whitespace-pre-wrap">{t.body}</p>
            {t.replies.map((r) => (
              <p key={r.id} className="mt-2.5 rounded-md bg-paper-deep px-3 py-2.5 text-sm whitespace-pre-wrap">
                <strong>{r.authorRole === "ADMIN" ? "Support team" : "Customer"}:</strong> {r.body}
              </p>
            ))}
            <div className="mt-4 flex flex-wrap items-end gap-2">
              <form action={replyTicketAction} className="flex flex-1 items-end gap-2">
                <input type="hidden" name="id" value={t.id} />
                <div className="flex-1">
                  <label htmlFor={`admin-reply-${t.id}`} className="sr-only">Reply to ticket: {t.subject}</label>
                  <input id={`admin-reply-${t.id}`} name="body" required maxLength={4000} className={inputCls} placeholder="Write a reply…" />
                </div>
                <button className={`${btnGhost} shrink-0 py-2.5`}>Send reply</button>
              </form>
              {t.status !== "RESOLVED" && (
                <form action={resolveTicketAction}><input type="hidden" name="id" value={t.id} />
                  <button className={`${btnGhost} py-2.5`}><CheckCircle2 size={14} aria-hidden /> Resolve</button></form>
              )}
            </div>
          </Card>
        ))}
        {tickets.length === 0 && (
          <div className="rounded-lg border border-dashed border-line-strong px-6 py-10 text-center">
            <p className="font-display text-xl font-semibold">No tickets</p>
            <p className="mt-1.5 text-sm text-ink-soft">When a customer writes to support, it will appear here.</p>
          </div>
        )}
      </div>
    </div>
  );
}

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { supportAction, supportReplyAction } from "@/lib/pdf-actions";
import { fmtDate } from "@/lib/status";
import { Badge, Card, Notice, inputCls } from "@/components/ui";
import { IdemField, SubmitButton } from "@/components/client-bits";
export const dynamic = "force-dynamic";
const STATUS: Record<string, string> = { OPEN: "Open", REPLIED: "Team replied", RESOLVED: "Resolved" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const tickets = await db.supportTicket.findMany({
    where: { userId: user.id }, orderBy: { updatedAt: "desc" },
    include: { replies: { orderBy: { createdAt: "asc" } } },
  });
  return (
    <div>
      <h1 className="font-display text-3xl font-medium tracking-tight">Support</h1>
      <p className="mt-1.5 text-ink-soft">Message our team. We reply within one business day, and replies appear here.</p>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.notice && <Notice>{sp.notice}</Notice>}
      </div>
      <Card className="mt-6 p-6">
        <form action={supportAction} className="space-y-4">
          <IdemField />
          <div>
            <label htmlFor="sup-sub" className="block text-sm font-semibold">Subject</label>
            <input id="sup-sub" name="subject" required className={`${inputCls} mt-1.5`} />
          </div>
          <div>
            <label htmlFor="sup-body" className="block text-sm font-semibold">Message</label>
            <textarea id="sup-body" name="body" rows={4} required className={`${inputCls} mt-1.5`} />
          </div>
          <SubmitButton pendingLabel="Sending…">Send to our team</SubmitButton>
        </form>
      </Card>
      <div className="mt-6 space-y-3">
        {tickets.map((t) => (
          <Card key={t.id} className="p-5">
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              {t.subject}
              <Badge tone={t.status === "RESOLVED" ? "verified" : t.status === "REPLIED" ? "inferred" : "neutral"}>
                {STATUS[t.status] ?? t.status}
              </Badge>
              <span className="text-sm font-normal text-ink-soft">{fmtDate(t.createdAt)}</span>
            </p>
            <p className="mt-2 text-sm whitespace-pre-wrap text-ink-soft">{t.body}</p>
            {t.replies.map((r) => (
              <p key={r.id} className={`mt-3 rounded-md px-3 py-2 text-sm whitespace-pre-wrap ${r.authorRole === "ADMIN" ? "bg-accent-soft text-accent-deep" : "bg-paper-deep text-ink"}`}>
                <strong>{r.authorRole === "ADMIN" ? "Louis Agent team" : "You"}:</strong> {r.body}
              </p>
            ))}
            <form action={supportReplyAction} className="mt-4 flex flex-wrap items-end gap-2">
              <input type="hidden" name="id" value={t.id} />
              <div className="min-w-56 flex-1">
                <label htmlFor={`reply-${t.id}`} className="block text-xs font-semibold text-ink-soft">Reply</label>
                <input id={`reply-${t.id}`} name="body" required className={`${inputCls} mt-1 py-2`} placeholder="Write a reply…" />
              </div>
              <SubmitButton pendingLabel="Sending…">Send reply</SubmitButton>
            </form>
          </Card>
        ))}
        {tickets.length === 0 && <p className="text-sm text-ink-soft">No support tickets yet.</p>}
      </div>
    </div>
  );
}

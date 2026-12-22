import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { supportAction, supportReplyAction } from "@/lib/pdf-actions";
import { reopenOwnTicketAction } from "./actions";
import { fmtDate, label } from "@/lib/status";
import { Badge, EmptyState, Notice, inputCls, MetaLabel } from "@/components/ui";
import { IdemField, SubmitButton } from "@/components/client-bits";
export const metadata = { title: "Support — AgentLuice" };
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
    <div className="rise">
      <div className="border-b border-line pb-3">
        <h1 className="display-md">Support</h1>
        <p className="mt-1 text-note text-ink-soft">Message our team — first reply within 1 business day, replies land here.</p>
      </div>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-4"><Notice>{sp.notice}</Notice></div>}
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <section className="panel p-5 lg:sticky lg:top-4">
          <h2 className="text-body font-semibold tracking-tight">New message</h2>
          <form action={supportAction} className="mt-4 space-y-4">
            <IdemField />
            <div>
              <label htmlFor="sup-sub" className="block text-note font-semibold">Subject</label>
              <input id="sup-sub" name="subject" required className={`${inputCls} mt-1.5`} placeholder="What do you need help with?" />
            </div>
            <div>
              <label htmlFor="sup-body" className="block text-note font-semibold">Message</label>
              <textarea id="sup-body" name="body" rows={3} required className={`${inputCls} mt-1.5`} placeholder="Tell us what happened, and what you expected." />
            </div>
            <SubmitButton className="w-full rounded-full" pendingLabel="Sending…">Send to our team</SubmitButton>
          </form>
        </section>
        <div className="space-y-3">
          <h2 className="flex items-baseline gap-2 text-body font-semibold tracking-tight">
            Your tickets
            <span className="font-mono text-xs font-medium text-ink-faint tabular-nums">{tickets.length}</span>
          </h2>
          {tickets.map((t) => (
            <article key={t.id} className="panel overflow-hidden">
              <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3.5">
                <h3 className="text-sm font-semibold">{t.subject}</h3>
                <Badge tone={t.status === "RESOLVED" ? "active" : t.status === "REPLIED" ? "pending" : "neutral"}>
                  {label(STATUS, t.status)}
                </Badge>
                <span className="ml-auto text-xs text-ink-faint tabular-nums">{fmtDate(t.createdAt)}</span>
              </div>
              <div className="space-y-3 px-5 py-4">
                <div>
                  <MetaLabel as="p" className="text-ink-faint">You</MetaLabel>
                  <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-ink-soft">{t.body}</p>
                </div>
                {t.replies.map((r) => (
                  <div key={r.id} className={`rounded-xl border px-4 py-3 ${r.authorRole === "ADMIN" ? "border-accent/25 bg-accent-soft/60" : "border-line bg-surface-2"}`}>
                    <MetaLabel as="p" className={`${r.authorRole === "ADMIN" ? "text-accent-deep" : "text-ink-faint"}`}>
                      {r.authorRole === "ADMIN" ? "AgentLuice team" : "You"} · {fmtDate(r.createdAt)}
                    </MetaLabel>
                    <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap">{r.body}</p>
                  </div>
                ))}
                {t.status === "RESOLVED" ? (
                  <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
                    <p className="min-w-0 flex-1 basis-56 text-sm text-ink-soft">Resolved. Still need help? Reopen — same conversation continues.</p>
                    <form action={reopenOwnTicketAction}>
                      <input type="hidden" name="id" value={t.id} />
                      <SubmitButton className="rounded-full" pendingLabel="Reopening…">Reopen this ticket</SubmitButton>
                    </form>
                  </div>
                ) : (
                <form action={supportReplyAction} className="flex flex-wrap items-end gap-2 border-t border-line pt-4">
                  <input type="hidden" name="id" value={t.id} />
                  <div className="min-w-0 flex-1 basis-56">
                    <label htmlFor={`reply-${t.id}`} className="block text-xs font-semibold text-ink-soft">Reply</label>
                    <textarea id={`reply-${t.id}`} name="body" rows={3} required maxLength={2000} className={`${inputCls} mt-1`} placeholder="Write a reply…" />
                  </div>
                  <SubmitButton className="rounded-full" pendingLabel="Sending…">Send reply</SubmitButton>
                </form>
                )}
              </div>
            </article>
          ))}
          {tickets.length === 0 && (
            <EmptyState title="No support tickets yet."
              action={<a href="#sup-sub" className="inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-surface px-4 text-note font-semibold text-accent-deep">Write a message</a>}>
              Send a message and our team will reply here.
            </EmptyState>
          )}
        </div>
      </div>
    </div>
  );
}

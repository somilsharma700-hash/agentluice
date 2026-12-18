import { db } from "@/lib/db";
import { replyTicketAction, resolveTicketAction } from "@/lib/actions";
import { inputCls, btnGhost } from "@/components/ui";

export default async function AdminSupport() {
  const tickets = await db.supportTicket.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: { user: { select: { email: true } }, workspace: { select: { title: true } }, replies: { orderBy: { createdAt: "asc" } } },
  });
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-black">Support queue</h1>
      <div className="mt-4 space-y-4">
        {tickets.map((t) => (
          <article key={t.id} className="receipt rounded-xl p-4">
            <p className="font-black">{t.subject} <span className="text-xs text-ink-soft">· {t.status}</span></p>
            <p className="text-sm text-ink-soft">{t.user.email}{t.workspace ? ` · ${t.workspace.title}` : ""}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm">{t.body}</p>
            {t.replies.map((r) => (
              <p key={r.id} className="mt-2 whitespace-pre-wrap rounded bg-paper-deep px-3 py-2 text-sm">
                <strong>{r.authorRole === "ADMIN" ? "Support team" : "Customer"}:</strong> {r.body}
              </p>
            ))}
            <div className="mt-3 flex flex-wrap gap-2">
              <form action={replyTicketAction} className="flex flex-1 gap-2">
                <input type="hidden" name="id" value={t.id} />
                <input name="body" required maxLength={4000} className={inputCls} placeholder="Jawab likho…" />
                <button className={`${btnGhost} shrink-0`}>Jawab bhejo</button>
              </form>
              {t.status !== "RESOLVED" && (
                <form action={resolveTicketAction}><input type="hidden" name="id" value={t.id} />
                  <button className={btnGhost}>Resolve</button></form>
              )}
            </div>
          </article>
        ))}
        {tickets.length === 0 && <p className="text-ink-soft">Koi ticket nahi.</p>}
      </div>
    </div>
  );
}

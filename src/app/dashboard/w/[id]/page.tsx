import { randomUUID } from "crypto";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  sendMessageAction, editFactAction, generateBriefAction, saveBriefAction,
  restoreBriefAction, generateRecommendationsAction, recommendationStatusAction,
  createTicketAction, replyTicketAction, renameWorkspaceAction, archiveWorkspaceAction,
} from "@/lib/actions";
import { Notice, EvidenceBadge, inputCls, btnCls, btnGhost } from "@/components/ui";
import { SLOTS, BRIEF_SECTIONS, sufficiency, consistencyChecks } from "@/lib/consultant";
import { aiConfigured } from "@/lib/ai";

export default async function WorkspacePage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const ws = await db.workspace.findFirst({
    where: { id, ownerId: user.id },
    include: {
      messages: { orderBy: { createdAt: "asc" } },
      facts: true,
      brief: { include: { versions: { orderBy: { version: "desc" } } } },
      recommendations: { orderBy: { createdAt: "desc" } },
      tickets: { orderBy: { createdAt: "desc" }, include: { replies: { orderBy: { createdAt: "asc" } } } },
    },
  });
  if (!ws) notFound();
  const suf = Math.round(sufficiency(ws.facts) * 100);
  const sections: Record<string, string> = ws.brief ? JSON.parse(ws.brief.sections) : {};
  const issues = ws.brief ? consistencyChecks(sections, ws.facts) : [];

  return (
    <div className="py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black">{ws.title}</h1>
          <p className="mt-1 text-sm text-ink-soft">
            Jaankari {suf}% · {aiConfigured() ? "Asli AI juda hai" : "Test AI (labelled fallback) — asli AI abhi juda nahi"}
            {ws.status === "ARCHIVED" ? " · Archive" : ""}
          </p>
          <div className="mt-2 h-2 w-56 rounded bg-paper-deep"><div className="h-2 rounded bg-teal-deep" style={{ width: `${suf}%` }} /></div>
        </div>
        <div className="flex gap-2">
          <form action={archiveWorkspaceAction}><input type="hidden" name="id" value={ws.id} />
            <button className={btnGhost}>{ws.status === "ARCHIVED" ? "Wapas lao" : "Archive"}</button></form>
        </div>
      </div>
      <form action={renameWorkspaceAction} className="mt-3 flex max-w-md gap-2">
        <input type="hidden" name="id" value={ws.id} />
        <input name="title" defaultValue={ws.title} maxLength={120} className={inputCls} />
        <button className={btnGhost}>Naam badlo</button>
      </form>

      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.cap && <Notice tone="err">Aaj ki AI seema poori ho gayi hai.</Notice>}
        {sp.ticket && <Notice>Support ticket ban gaya.</Notice>}
      </div>

      <nav className="sticky top-16 z-30 mt-6 flex gap-2 overflow-x-auto bg-paper py-2 text-sm font-bold">
        {[["#chat", "Consultant"], ["#memory", "Memory"], ["#brief", "Brief"], ["#recommendations", "Sujhaav"], ["#support", "Support"]].map(([h, t]) => (
          <a key={h} href={h} className="whitespace-nowrap rounded-full border border-line px-3 py-1.5">{t}</a>
        ))}
      </nav>

      <section id="chat" className="receipt mt-4 rounded-xl p-4 md:p-5">
        <h2 className="font-display text-xl font-black">AI Consultant se baat</h2>
        <div className="mt-4 space-y-3">
          {ws.messages.map((m) => (
            <div key={m.id} className={m.role === "USER" ? "flex justify-end" : "flex justify-start"}>
              <div className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm md:max-w-[75%] ${m.role === "USER" ? "bg-ink text-paper" : "border border-line bg-white"}`}>
                {m.content}
              </div>
            </div>
          ))}
          {ws.messages.length === 0 && <p className="text-sm text-ink-soft">Pehla message bhejo — apna idea batao.</p>}
        </div>
        <form action={sendMessageAction} className="mt-4 flex gap-2">
          <input type="hidden" name="workspaceId" value={ws.id} />
          <input type="hidden" name="idempotencyKey" value={randomUUID()} />
          <input name="text" required maxLength={4000} className={inputCls} placeholder="Jawab likho…" autoComplete="off" />
          <button className={`${btnCls} shrink-0`}>Bhejo</button>
        </form>
      </section>

      <section id="memory" className="receipt mt-6 rounded-xl p-4 md:p-5">
        <h2 className="font-display text-xl font-black">Consultant ki memory</h2>
        <p className="mt-1 text-sm text-ink-soft">Jo yahan hai, consultant use yaad rakhta hai aur dobara nahi poochta. Galat ho to tum khud badal sakte ho.</p>
        <div className="mt-4 space-y-3">
          {SLOTS.map((slot) => {
            const fact = ws.facts.find((f) => f.key === slot.key);
            return (
              <form key={slot.key} action={editFactAction} className="flex flex-wrap items-center gap-2 border-b border-dashed border-line pb-3">
                <input type="hidden" name="workspaceId" value={ws.id} />
                <input type="hidden" name="key" value={slot.key} />
                <span className="w-32 text-sm font-black">{slot.label}</span>
                <input name="value" defaultValue={fact?.value ?? ""} placeholder="Unknown — abhi pata nahi" className={`${inputCls} min-w-48 flex-1`} />
                <EvidenceBadge value={fact?.evidence ?? "UNKNOWN"} />
                <button className={btnGhost}>Save</button>
              </form>
            );
          })}
        </div>
      </section>

      <section id="brief" className="receipt mt-6 rounded-xl p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-black">Business Brief {ws.brief ? `(v${ws.brief.version})` : ""}</h2>
          <div className="flex gap-2">
            <form action={generateBriefAction}><input type="hidden" name="workspaceId" value={ws.id} />
              <button className={btnGhost}>{ws.brief ? "Memory se dobara banao" : "Brief banao"}</button></form>
            {ws.brief && <a href={`/dashboard/w/${ws.id}/export`} className={btnGhost}>Download (.md)</a>}
          </div>
        </div>
        {issues.length > 0 && (
          <div className="mt-3 rounded-lg border border-marigold/50 bg-marigold/10 px-4 py-3 text-sm font-semibold">
            Dhyaan do: {issues.join(" ")}
          </div>
        )}
        {ws.brief ? (
          <>
            <form action={saveBriefAction} className="mt-4 space-y-4">
              <input type="hidden" name="workspaceId" value={ws.id} />
              {BRIEF_SECTIONS.map((s) => (
                <label key={s.key} className="block text-sm font-black">{s.label}
                  <textarea name={`section_${s.key}`} rows={3} defaultValue={sections[s.key] ?? ""} className={`${inputCls} mt-1 font-normal`} />
                </label>
              ))}
              <button className={btnCls}>Brief save karo (naya version banega)</button>
            </form>
            <h3 className="mt-6 font-black">Purane versions</h3>
            <ul className="mt-2 space-y-2 text-sm">
              {ws.brief.versions.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center gap-2">
                  <span>v{v.version} — {v.note} · {v.createdAt.toLocaleString("en-IN")}</span>
                  {v.version !== ws.brief!.version && (
                    <form action={restoreBriefAction}>
                      <input type="hidden" name="workspaceId" value={ws.id} />
                      <input type="hidden" name="version" value={v.version} />
                      <button className={btnGhost}>Ye wapas lao</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : <p className="mt-3 text-sm text-ink-soft">Abhi brief nahi bana. Consultant se baat karke upar wala button dabao.</p>}
      </section>

      <section id="recommendations" className="receipt mt-6 rounded-xl p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-black">Sujhaav (Recommendations)</h2>
          <form action={generateRecommendationsAction}><input type="hidden" name="workspaceId" value={ws.id} />
            <button className={btnGhost}>Sujhaav banao</button></form>
        </div>
        {suf < 67 && <p className="mt-2 text-sm text-ink-soft">Jaankari {suf}% hai. Kam se kam 67% par sujhaav milte hain — aadhi jaankari par salah dena galat hoga.</p>}
        <div className="mt-4 space-y-3">
          {ws.recommendations.map((r) => (
            <article key={r.id} className="rounded-lg border border-line bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-black">{r.title}</h3>
                <EvidenceBadge value={r.evidence} />
                <span className="text-xs font-bold text-ink-soft">{r.priority} · bharosa {r.confidence}% · {r.status}</span>
              </div>
              <p className="mt-1 text-sm text-ink-soft">{r.reason}</p>
              <div className="mt-3 flex gap-2">
                {["ACCEPTED", "DISMISSED"].map((st) => (
                  <form key={st} action={recommendationStatusAction}>
                    <input type="hidden" name="workspaceId" value={ws.id} />
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value={st} />
                    <button className={btnGhost}>{st === "ACCEPTED" ? "Manzoor" : "Chhodo"}</button>
                  </form>
                ))}
              </div>
            </article>
          ))}
          {ws.recommendations.length === 0 && <p className="text-sm text-ink-soft">Abhi koi sujhaav nahi.</p>}
        </div>
      </section>

      <section id="support" className="receipt mt-6 rounded-xl p-4 md:p-5">
        <h2 className="font-display text-xl font-black">Insaan se madad (Support)</h2>
        <form action={createTicketAction} className="mt-3 space-y-3">
          <input type="hidden" name="workspaceId" value={ws.id} />
          <input name="subject" required maxLength={160} className={inputCls} placeholder="Problem ek line me" />
          <textarea name="body" required rows={3} maxLength={4000} className={inputCls} placeholder="Detail me batao…" />
          <button className={btnCls}>Support ko bhejo</button>
        </form>
        <div className="mt-5 space-y-4">
          {ws.tickets.map((t) => (
            <article key={t.id} className="rounded-lg border border-line bg-white p-4">
              <p className="font-black">{t.subject} <span className="text-xs text-ink-soft">· {t.status}</span></p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-ink-soft">{t.body}</p>
              {t.replies.map((r) => (
                <p key={r.id} className="mt-2 whitespace-pre-wrap rounded bg-paper-deep px-3 py-2 text-sm">
                  <strong>{r.authorRole === "ADMIN" ? "Support team" : "Tum"}:</strong> {r.body}
                </p>
              ))}
              <form action={replyTicketAction} className="mt-3 flex gap-2">
                <input type="hidden" name="id" value={t.id} />
                <input name="body" required maxLength={4000} className={inputCls} placeholder="Jawab likho…" />
                <button className={`${btnGhost} shrink-0`}>Bhejo</button>
              </form>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

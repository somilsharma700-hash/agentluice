import { randomUUID } from "crypto";
import { notFound } from "next/navigation";
import { Archive, ArchiveRestore, Download, FlaskConical, History, LifeBuoy, MessageSquare, Printer, Send } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  sendMessageAction, editFactAction, generateBriefAction, saveBriefAction,
  restoreBriefAction, generateRecommendationsAction, recommendationStatusAction,
  createTicketAction, replyTicketAction, renameWorkspaceAction, archiveWorkspaceAction,
  submitFeedbackAction,
} from "@/lib/actions";
import { Notice, EvidenceBadge, inputCls, btnCls, btnGhost, Card, Badge, SectionHeading } from "@/components/ui";
import { SLOTS, BRIEF_SECTIONS, sufficiency, consistencyChecks, isMeaningfulFact } from "@/lib/consultant";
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
  const live = aiConfigured();

  return (
    <div className="py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Idea workspace</p>
          <h1 className="mt-1.5 font-display text-3xl font-medium tracking-tight">{ws.title}</h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
            <span>Information {suf}%</span>
            <span aria-hidden>·</span>
            {live ? <span>Live AI connected</span> : (
              <span className="inline-flex items-center gap-1 font-medium text-marigold">
                <FlaskConical size={14} aria-hidden /> Test mode (labelled fallback) — no live AI connected yet
              </span>
            )}
            {ws.status === "ARCHIVED" && <Badge>Archived</Badge>}
          </p>
          <div className="mt-2.5 h-1.5 w-56 rounded-full bg-paper-deep" role="img" aria-label={`Information ${suf} percent`}>
            <div className="h-1.5 rounded-full bg-accent" style={{ width: `${suf}%` }} />
          </div>
        </div>
        <form action={archiveWorkspaceAction}><input type="hidden" name="id" value={ws.id} />
          <button className={btnGhost}>
            {ws.status === "ARCHIVED"
              ? <><ArchiveRestore size={14} aria-hidden /> Restore</>
              : <><Archive size={14} aria-hidden /> Archive</>}
          </button></form>
      </div>
      <form action={renameWorkspaceAction} className="mt-4 flex max-w-md items-end gap-2">
        <input type="hidden" name="id" value={ws.id} />
        <div className="flex-1">
          <label htmlFor="ws-rename" className="block text-xs font-semibold tracking-wide text-ink-soft uppercase">Workspace name</label>
          <input id="ws-rename" name="title" defaultValue={ws.title} maxLength={120} className={`${inputCls} mt-1`} />
        </div>
        <button className={`${btnGhost} shrink-0 py-2.5`}>Rename</button>
      </form>

      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.cap && <Notice tone="err">Today&apos;s AI limit for this workspace has been reached. The conversation and brief are saved; try again tomorrow or ask support.</Notice>}
        {sp.ticket && <Notice>Your support ticket has been created.</Notice>}
        {sp.feedback && <Notice>Thank you — your feedback has been recorded.</Notice>}
      </div>

      <nav aria-label="Workspace sections" className="sticky top-[57px] z-30 mt-6 flex gap-1 overflow-x-auto border-b border-line bg-paper/95 py-1 text-sm font-medium backdrop-blur">
        {[["#chat", "Consultant"], ["#memory", "Memory"], ["#brief", "Brief"], ["#recommendations", "Recommendations"], ["#support", "Support"], ["#feedback", "Feedback"]].map(([h, t]) => (
          <a key={h} href={h} className="shrink-0 rounded-md px-3 py-1.5 whitespace-nowrap text-ink-soft hover:bg-paper-deep hover:text-ink">{t}</a>
        ))}
      </nav>

      <Card id="chat" className="mt-6 scroll-mt-32 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionHeading index="01" title="Consultant" />
          <p className="text-xs font-medium text-ink-soft">
            Interface and brief labels are in English. Write in English, Hindi, or
            Hinglish — the live consultant replies in your language; the test-mode
            fallback replies in English.
          </p>
        </div>
        {!live && (
          <p className="mt-3 flex gap-2 rounded-md border border-marigold/40 bg-[#f6ecd4] px-3.5 py-2.5 text-sm leading-relaxed text-marigold">
            <FlaskConical size={16} className="mt-0.5 shrink-0" aria-hidden />
            <span>Test mode: replies come from a labelled fallback, not a live AI. The questions, memory, and evidence labels work as designed.</span>
          </p>
        )}
        <div className="mt-5 space-y-3">
          {ws.messages.map((m) => {
            let meta: { fallback?: boolean } = {};
            try { meta = JSON.parse(m.meta ?? "{}"); } catch { meta = {}; }
            return (
            <div key={m.id} className={m.role === "USER" ? "flex justify-end" : "flex justify-start"}>
              <div className={`max-w-[88%] rounded-lg px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap md:max-w-[75%] ${m.role === "USER" ? "bg-ink text-paper" : "border border-line bg-paper"}`}>
                <p className={`mb-1 flex flex-wrap items-center gap-2 font-mono text-[10px] font-semibold tracking-widest uppercase ${m.role === "USER" ? "text-paper/70" : "text-accent"}`}>
                  {m.role === "USER" ? "You" : "Consultant"}
                  {m.role === "ASSISTANT" && meta.fallback && (
                    <span className="rounded-sm bg-[#f6ecd4] px-1.5 py-0.5 text-[10px] text-marigold normal-case">
                      Test-mode fallback reply
                    </span>
                  )}
                </p>
                {m.content}
              </div>
            </div>
            );
          })}
          {ws.messages.length === 0 && (
            <p className="rounded-md border border-dashed border-line-strong px-4 py-6 text-center text-sm text-ink-soft">
              Send the first message — describe the idea as you would to a friend.
            </p>
          )}
        </div>
        <form action={sendMessageAction} className="mt-5 flex items-end gap-2">
          <input type="hidden" name="workspaceId" value={ws.id} />
          <input type="hidden" name="idempotencyKey" value={randomUUID()} />
          <div className="flex-1">
            <label htmlFor="chat-text" className="sr-only">Your reply to the consultant</label>
            <input id="chat-text" name="text" required maxLength={4000} className={inputCls} placeholder="Write your answer…" autoComplete="off" />
          </div>
          <button className={`${btnCls} shrink-0 py-2.5`}><Send size={15} aria-hidden /> Send</button>
        </form>
      </Card>

      <Card id="memory" className="mt-6 scroll-mt-32 p-5 md:p-6">
        <SectionHeading index="02" title="Memory — what we know so far" />
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
          This is what the consultant remembers, so you should not be asked twice.
          Labels: <strong>Stated by you</strong> means you said it — it has not been
          externally verified. <strong>Inferred</strong> is a reasoned guess.{" "}
          <strong>Unknown</strong> is not known yet. If anything is wrong, correct it
          here — your edit wins.
        </p>
        <div className="mt-4">
          {SLOTS.map((slot) => {
            const fact = ws.facts.find((f) => f.key === slot.key);
            return (
              <form key={slot.key} action={editFactAction} className="flex flex-wrap items-center gap-2 border-b border-line py-3 last:border-b-0">
                <input type="hidden" name="workspaceId" value={ws.id} />
                <input type="hidden" name="key" value={slot.key} />
                <span className="w-32 text-sm font-semibold">
                  {slot.label}
                  {slot.core && <span className="ml-1.5 font-mono text-[10px] tracking-wider text-accent uppercase">core</span>}
                </span>
                <label htmlFor={`fact-${slot.key}`} className="sr-only">{slot.label}</label>
                <input id={`fact-${slot.key}`} name="value" defaultValue={fact?.value ?? ""} placeholder="Unknown — not answered yet" className={`${inputCls} min-w-48 flex-1 py-2`} />
                <EvidenceBadge value={fact?.evidence ?? "UNKNOWN"} />
                <button className={btnGhost}>Save</button>
                {fact && fact.value.trim() && !isMeaningfulFact(slot.key, fact.value) && (
                  <span className="w-full text-xs font-medium text-marigold">
                    Too brief to count toward the core picture — add a little detail.
                  </span>
                )}
              </form>
            );
          })}
        </div>
      </Card>

      <Card id="brief" className="mt-6 scroll-mt-32 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeading index="03" title={<>Business Brief {ws.brief ? `(v${ws.brief.version})` : ""}</>} />
          <div className="flex flex-wrap gap-2">
            <form action={generateBriefAction}><input type="hidden" name="workspaceId" value={ws.id} />
              <button className={btnGhost}>{ws.brief ? "Regenerate from memory" : "Generate brief"}</button></form>
            {ws.brief && (
              <>
                <a href={`/dashboard/w/${ws.id}/export`} className={btnGhost}>
                  <Download size={14} aria-hidden /> Download (.md)
                </a>
                <a href={`/dashboard/w/${ws.id}/print`} className={btnGhost}>
                  <Printer size={14} aria-hidden /> Print / share view
                </a>
              </>
            )}
          </div>
        </div>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
          Your document. Edit any section; every save becomes a new version, and earlier
          versions can be restored below.{" "}
          {!live
            ? "Test mode: the brief is generated by a structured template from your recorded facts, not by a live AI."
            : "The brief is generated by a structured template from your recorded facts."}{" "}
          {ws.brief && "Regenerating creates a new version from memory and replaces the sections below — your edits stay in version history and can be restored."}
        </p>
        {issues.length > 0 && (
          <div className="mt-4 rounded-md border border-marigold/40 bg-[#f6ecd4] px-4 py-3 text-sm font-medium text-marigold">
            Worth checking: {issues.join(" ")}
          </div>
        )}
        {ws.brief ? (
          <>
            <form action={saveBriefAction} className="mt-5 space-y-5">
              <input type="hidden" name="workspaceId" value={ws.id} />
              {BRIEF_SECTIONS.map((s, i) => (
                <div key={s.key}>
                  <label htmlFor={`section-${s.key}`} className="flex items-baseline gap-2 text-sm font-semibold">
                    <span className="font-mono text-[11px] text-accent">{String(i + 1).padStart(2, "0")}</span> {s.label}
                  </label>
                  <textarea id={`section-${s.key}`} name={`section_${s.key}`} rows={3} defaultValue={sections[s.key] ?? ""} className={`${inputCls} mt-1.5 font-display text-[15px] leading-relaxed`} />
                </div>
              ))}
              <button className={btnCls}>Save brief (creates a new version)</button>
            </form>
            <h3 className="mt-8 flex items-center gap-2 font-semibold">
              <History size={16} className="text-accent" aria-hidden /> Version history
            </h3>
            <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
              {ws.brief.versions.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
                  <span className="font-mono text-xs font-semibold">v{v.version}</span>
                  <span className="text-ink-soft">{v.note} · {v.createdAt.toLocaleString("en-IN")}</span>
                  {v.version === ws.brief!.version && <Badge tone="verified">Current</Badge>}
                  {v.version !== ws.brief!.version && (
                    <form action={restoreBriefAction} className="ml-auto">
                      <input type="hidden" name="workspaceId" value={ws.id} />
                      <input type="hidden" name="version" value={v.version} />
                      <button className={btnGhost}>Restore this version</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-4 rounded-md border border-dashed border-line-strong px-4 py-6 text-center text-sm text-ink-soft">
            No brief yet. Talk to the consultant above, then generate the first version —
            Unknowns will be shown as Unknowns, not filled in.
          </p>
        )}
      </Card>

      <Card id="recommendations" className="mt-6 scroll-mt-32 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeading index="04" title="Recommendations & next tests" />
          <form action={generateRecommendationsAction}><input type="hidden" name="workspaceId" value={ws.id} />
            <button className={btnGhost}>Generate recommendations</button></form>
        </div>
        {suf < 67 ? (
          <p className="mt-3 max-w-2xl rounded-md border border-line bg-paper px-4 py-3 text-sm leading-relaxed text-ink-soft">
            <strong className="text-ink">Not yet.</strong> Information is {suf}%;
            recommendations need at least 67% of the core picture. Advice on half the
            facts would be a guess dressed as counsel — answer the open core questions in
            Memory first.
          </p>
        ) : (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
            Each recommendation is derived from your recorded facts and unknowns, and
            states its reason, evidence label, and next test — no invented confidence
            figures. {!live ? "Test mode: these are structured templates built from your facts, not live-AI advice." : "These are structured templates built from your facts."}{" "}
            Accept one and it becomes a tracked next test; mark it Done when the test
            has run, or Dismiss it — either way the record stays.
          </p>
        )}
        <div className="mt-4 space-y-3">
          {ws.recommendations.map((r) => (
            <article key={r.id} className="rounded-lg border border-line bg-paper p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold">{r.title}</h3>
                <EvidenceBadge value={r.evidence} />
                <span className="font-mono text-[11px] tracking-wide text-ink-soft uppercase">
                  {r.priority} priority · {r.status}
                </span>
                {r.status === "ACCEPTED" && <Badge tone="verified">Next test</Badge>}
                {r.status === "DONE" && <Badge>Test done</Badge>}
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{r.reason}</p>
              <form action={recommendationStatusAction} className="mt-3 flex flex-wrap items-end gap-2">
                <input type="hidden" name="workspaceId" value={ws.id} />
                <input type="hidden" name="id" value={r.id} />
                <div>
                  <label htmlFor={`rec-status-${r.id}`} className="block text-xs font-semibold tracking-wide text-ink-soft uppercase">
                    Next-test status
                  </label>
                  <select id={`rec-status-${r.id}`} name="status" defaultValue={r.status} className={`${inputCls} mt-1 w-auto py-2`}>
                    <option value="PENDING">Pending</option>
                    <option value="ACCEPTED">Accepted — next test</option>
                    <option value="DONE">Done</option>
                    <option value="DISMISSED">Dismissed</option>
                  </select>
                </div>
                <button className={`${btnGhost} py-2.5`}>Save status</button>
              </form>
            </article>
          ))}
          {ws.recommendations.length === 0 && (
            <p className="text-sm text-ink-soft">No recommendations yet.</p>
          )}
        </div>
      </Card>

      <Card id="support" className="mt-6 scroll-mt-32 p-5 md:p-6">
        <SectionHeading index="05" title="Support — a human, when you need one" />
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
          Stuck, or something looks wrong? Write to support. Your message stays attached
          to this workspace.
        </p>
        <form action={createTicketAction} className="mt-4 space-y-3">
          <input type="hidden" name="workspaceId" value={ws.id} />
          <div>
            <label htmlFor="ticket-subject" className="block text-sm font-semibold">Subject</label>
            <input id="ticket-subject" name="subject" required maxLength={160} className={`${inputCls} mt-1.5`} placeholder="The problem in one line" />
          </div>
          <div>
            <label htmlFor="ticket-body" className="block text-sm font-semibold">Details</label>
            <textarea id="ticket-body" name="body" required rows={3} maxLength={4000} className={`${inputCls} mt-1.5`} placeholder="What happened, and what did you expect?" />
          </div>
          <button className={btnCls}><LifeBuoy size={15} aria-hidden /> Send to support</button>
        </form>
        <div className="mt-6 space-y-4">
          {ws.tickets.map((t) => (
            <article key={t.id} className="rounded-lg border border-line bg-paper p-4">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                {t.subject}
                <Badge tone={t.status === "RESOLVED" ? "verified" : "inferred"}>{t.status}</Badge>
              </p>
              <p className="mt-1.5 text-sm whitespace-pre-wrap text-ink-soft">{t.body}</p>
              {t.replies.map((r) => (
                <p key={r.id} className="mt-2.5 rounded-md bg-paper-deep px-3 py-2.5 text-sm whitespace-pre-wrap">
                  <strong>{r.authorRole === "ADMIN" ? "Support team" : "You"}:</strong> {r.body}
                </p>
              ))}
              <form action={replyTicketAction} className="mt-3 flex items-end gap-2">
                <input type="hidden" name="id" value={t.id} />
                <div className="flex-1">
                  <label htmlFor={`reply-${t.id}`} className="sr-only">Reply to ticket: {t.subject}</label>
                  <input id={`reply-${t.id}`} name="body" required maxLength={4000} className={inputCls} placeholder="Write a reply…" />
                </div>
                <button className={`${btnGhost} shrink-0 py-2.5`}>Reply</button>
              </form>
            </article>
          ))}
        </div>
      </Card>
    
      <Card id="feedback" className="mt-6 scroll-mt-32 p-5 md:p-6">
        <SectionHeading index="06" title="Was this helpful?" />
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
          Tell us plainly. Feedback goes to the team building this — it is how the consultant
          and the brief get better, and “not helpful” is as useful as praise.
        </p>
        <form action={submitFeedbackAction} className="mt-4 space-y-4">
          <input type="hidden" name="workspaceId" value={ws.id} />
          <div className="flex flex-wrap gap-4">
            <div>
              <label htmlFor="feedback-target" className="block text-sm font-semibold">About</label>
              <select id="feedback-target" name="targetType" defaultValue="consultant" className={`${inputCls} mt-1.5 w-auto`}>
                <option value="consultant">The consultant conversation</option>
                <option value="brief">The business brief</option>
              </select>
            </div>
            <fieldset>
              <legend className="text-sm font-semibold">Rating</legend>
              <div className="mt-2 flex gap-4 text-sm">
                <label className="inline-flex items-center gap-1.5">
                  <input type="radio" name="rating" value="helpful" required className="accent-[#0e5f52]" /> Helpful
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input type="radio" name="rating" value="not" required className="accent-[#0e5f52]" /> Not helpful
                </label>
              </div>
            </fieldset>
          </div>
          <div>
            <label htmlFor="feedback-note" className="block text-sm font-semibold">
              Note <span className="font-normal text-ink-soft">(optional — what worked, what did not)</span>
            </label>
            <textarea id="feedback-note" name="note" rows={3} maxLength={1000} className={`${inputCls} mt-1.5`} placeholder="For example: the questions were clear, but the brief repeated itself." />
          </div>
          <button className={btnCls}><MessageSquare size={15} aria-hidden /> Send feedback</button>
        </form>
      </Card>
    </div>
  );
}

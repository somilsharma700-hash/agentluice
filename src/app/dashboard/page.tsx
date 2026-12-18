import Link from "next/link";
import { ArrowRight, Check, CircleHelp, FlaskConical, ListChecks, MessagesSquare } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { createWorkspaceAction } from "@/lib/actions";
import { aiConfigured } from "@/lib/ai";
import { Notice, inputCls, btnCls, btnGhost, Card, Badge } from "@/components/ui";
import { SLOTS, sufficiency, isMeaningfulFact } from "@/lib/consultant";

type Step = { title: string; body: string; done: boolean };

const EXAMPLE_STARTS = [
  { label: "New business", title: "Premium clothing label, Jaipur", idea: "I want to start a premium clothing label in Jaipur, sold online first." },
  { label: "Existing shop, growing", title: "Grow my existing shop", idea: "My existing shop is running and I want to grow it — more repeat orders first, then a second outlet." },
  { label: "E-commerce", title: "E-commerce: home-care products", idea: "I want to sell home-care products online across India, starting with one hero product." },
  { label: "Service business", title: "Salon membership plan", idea: "I run an existing salon and want to add a subscription membership for regular customers." },
];

function Checklist({ steps, compact }: { steps: Step[]; compact?: boolean }) {
  return (
    <Card className={compact ? "mt-6 p-5" : "mt-6 p-6"}>
      <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
        <ListChecks size={19} className="text-accent" aria-hidden />
        "Your first brief, step by step"
      </h2>
      <ol className="mt-4 space-y-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span
              aria-hidden
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold ${
                s.done ? "bg-accent text-white" : "border border-line-strong text-ink-soft"
              }`}
            >
              {s.done ? <Check size={13} /> : i + 1}
            </span>
            <div>
              <p className={`font-semibold ${s.done ? "text-ink-soft line-through decoration-accent/50" : ""}`}>
                {s.title}
                <span className="sr-only">{s.done ? " (done)" : " (not done yet)"}</span>
              </p>
              {!compact && <p className="mt-0.5 max-w-xl text-sm leading-relaxed text-ink-soft">{s.body}</p>}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-ink-soft">
        Want to see the destination first?{" "}
        <Link href="/#sample" className="font-medium text-accent-deep underline">
          Look at a sample brief
        </Link>{" "}
        — it is labelled sample data, not a customer&apos;s brief.
      </p>
    </Card>
  );
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const workspaces = await db.workspace.findMany({
    where: { ownerId: user.id }, orderBy: { updatedAt: "desc" },
    include: {
      facts: true, brief: { select: { id: true } }, _count: { select: { messages: true } },
      recommendations: {
        where: { status: "ACCEPTED" }, orderBy: { createdAt: "asc" }, take: 1,
        select: { id: true, title: true },
      },
    },
  });
  const live = aiConfigured();
  const hasBrief = workspaces.some((w) => w.brief);
  const steps: Step[] = [
    {
      title: "Create your idea",
      body: "Name it and say it in a line or two, as you would to a friend. No long form.",
      done: workspaces.length > 0,
    },
    {
      title: "Answer the consultant",
      body: "One question at a time — first customer, problem, offer, place, budget. Answers are remembered, so you should not be asked twice; correct anything we record.",
      done: workspaces.some((w) => w._count.messages >= 2),
    },
    {
      title: "Review the memory labels",
      body: "Recorded facts are labelled Stated by you, Inferred, or Unknown. Correct anything wrong — your edit wins.",
      done: workspaces.some((w) => w.facts.length > 0),
    },
    {
      title: "Generate your brief",
      body: "A structured document you own and can edit. Unknowns stay Unknown until there is evidence.",
      done: hasBrief,
    },
    {
      title: "Export or share it when ready",
      body: "Download the brief as Markdown, or open the print view to share a clean copy — brief only, never your chat.",
      done: false,
    },
  ];
  return (
    <div className="py-10">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Your desk</p>
      <h1 className="mt-2 font-display text-3xl font-medium tracking-tight">
        {user.name.split(" ")[0]}, your ideas
      </h1>
      <p className="mt-1.5 max-w-xl leading-relaxed text-ink-soft">
        Each idea has its own consultant conversation, memory, and brief. Information
        shows how much of the core picture is known — not how good the idea is.
      </p>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.ticket && <Notice>Your support ticket has been created. Replies will appear in that workspace.</Notice>}
        {sp.feedback && <Notice>Thank you — your feedback has been recorded.</Notice>}
      </div>

      {!live && (
        <p className="mt-5 flex gap-2.5 rounded-md border border-marigold/40 bg-[#f6ecd4] px-4 py-3 text-sm leading-relaxed text-marigold">
          <FlaskConical size={17} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            <strong>Test mode.</strong> No live AI is connected yet — consultant replies
            come from a labelled fallback, and briefs and recommendations are structured
            templates built from your recorded facts. Preview data may be reset, so do
            not keep the only copy of anything important here.
          </span>
        </p>
      )}

      <Card id="create" className="mt-7 scroll-mt-24">
        <form action={createWorkspaceAction} className="space-y-4 p-6">
          <h2 className="font-display text-xl font-semibold">Start a new idea or growth plan</h2>
          <div>
            <p className="text-sm text-ink-soft">Example starting points — tap one to prefill, then make it yours:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {EXAMPLE_STARTS.map((ex) => (
                <Link
                  key={ex.label}
                  href={`/dashboard?${new URLSearchParams({ title: ex.title, idea: ex.idea })}#create`}
                  className="rounded-full border border-line-strong px-3 py-1.5 text-sm font-medium hover:border-accent hover:text-accent-deep"
                >
                  {ex.label}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="ws-title" className="block text-sm font-semibold">Idea name</label>
            <input id="ws-title" name="title" required maxLength={120} defaultValue={(sp.title ?? "").slice(0, 120)} className={`${inputCls} mt-1.5`} placeholder="For example: Premium clothing label, Jaipur" />
          </div>
          <div>
            <label htmlFor="ws-idea" className="block text-sm font-semibold">
              The idea, in a line or two <span className="font-normal text-ink-soft">(optional)</span>
            </label>
            <textarea id="ws-idea" name="idea" rows={3} maxLength={1000} defaultValue={(sp.idea ?? "").slice(0, 1000)} className={`${inputCls} mt-1.5`} placeholder="Say it as you would to a friend. The consultant will ask the next question." />
          </div>
          <button className={btnCls}>Create idea and start talking <ArrowRight size={16} aria-hidden /></button>
        </form>
      </Card>


      {workspaces.length === 0 ? (
        <>
          <Checklist steps={steps} />
          <div className="mt-6 rounded-lg border border-dashed border-line-strong px-6 py-10 text-center">
            <p className="font-display text-xl font-semibold">No ideas yet</p>
            <p className="mx-auto mt-2 max-w-md leading-relaxed text-ink-soft">
              Start with the idea or growth plan as you would say it to a friend. The
              consultant asks structured questions and writes down what is known and
              what is not.
            </p>
          </div>
        </>
      ) : (
        <>
          {!hasBrief && <Checklist steps={steps} compact />}
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {workspaces.map((ws) => {
              const pct = Math.round(sufficiency(ws.facts) * 100);
              const biggestUnknown = SLOTS.find(
                (s) => s.core && !ws.facts.some((f) => f.key === s.key && isMeaningfulFact(f.key, f.value))
              );
              const openNextTest = ws.recommendations[0];
              return (
                <Link
                  key={ws.id}
                  href={`/dashboard/w/${ws.id}`}
                  className="group block rounded-lg border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(26,34,30,0.05)] transition-colors hover:border-accent/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold tracking-tight group-hover:text-accent-deep">{ws.title}</h3>
                    {ws.status === "ARCHIVED" && <Badge>Archived</Badge>}
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink-soft">
                    {ws.ideaSummary || "The idea itself is not written down yet."}
                  </p>
                  <div className="mt-4 h-1.5 rounded-full bg-paper-deep" role="img" aria-label={`Information ${pct} percent`}>
                    <div className="h-1.5 rounded-full bg-accent" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-ink-soft">
                    <span>Information {pct}%</span>
                    <span className="inline-flex items-center gap-1">
                      <MessagesSquare size={13} aria-hidden /> {ws._count.messages} messages
                    </span>
                    {biggestUnknown && (
                      <span className="inline-flex items-center gap-1">
                        <CircleHelp size={13} aria-hidden /> Biggest unknown: {biggestUnknown.label}
                      </span>
                    )}
                    <span>Updated {ws.updatedAt.toLocaleDateString("en-IN")}</span>
                  </p>
                  {openNextTest && (
                    <p className="mt-2.5 rounded-md bg-accent-soft px-3 py-2 text-sm font-medium text-accent-deep">
                      Next test: {openNextTest.title}
                    </p>
                  )}
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

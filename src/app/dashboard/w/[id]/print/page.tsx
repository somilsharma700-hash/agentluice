import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FlaskConical, Printer } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { BRIEF_SECTIONS, sufficiency } from "@/lib/consultant";
import { aiConfigured } from "@/lib/ai";
import { Badge, EvidenceBadge, btnGhost } from "@/components/ui";

// Share-safe print view: the brief only. No chat, no memory notes, no support
// tickets — so a printed/PDF copy can be shown to a co-founder without
// exposing the private conversation behind it. It is a thinking document,
// not a lender-ready financial model.

const LABEL_TO_EVIDENCE: Record<string, string> = {
  "Stated by you": "VERIFIED", Inferred: "INFERRED", Unknown: "UNKNOWN",
  VERIFIED: "VERIFIED", INFERRED: "INFERRED", UNKNOWN: "UNKNOWN",
};
function renderWithLabels(text: string) {
  const parts = text.split(/\[(Stated by you|Inferred|Unknown|VERIFIED|INFERRED|UNKNOWN)\]/g);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <EvidenceBadge key={i} value={LABEL_TO_EVIDENCE[part]} />
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export default async function PrintBrief({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const ws = await db.workspace.findFirst({
    where: { id, ownerId: user.id },
    include: { brief: true, facts: true },
  });
  if (!ws) notFound();
  const live = aiConfigured();

  if (!ws.brief) {
    return (
      <div className="mx-auto max-w-2xl py-14 text-center">
        <h1 className="font-display text-3xl font-medium tracking-tight">No brief yet</h1>
        <p className="mx-auto mt-3 max-w-md leading-relaxed text-ink-soft">
          This workspace has no generated brief, so there is nothing to print yet.
          Talk to the consultant, then generate the first version.
        </p>
        <Link href={`/dashboard/w/${ws.id}#brief`} className={`${btnGhost} mt-6`}>
          <ArrowLeft size={14} aria-hidden /> Back to workspace
        </Link>
      </div>
    );
  }

  const sections: Record<string, string> = JSON.parse(ws.brief.sections);
  const suf = Math.round(sufficiency(ws.facts) * 100);

  return (
    <div className="mx-auto max-w-3xl py-10 print:py-0">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/dashboard/w/${ws.id}#brief`} className={btnGhost}>
          <ArrowLeft size={14} aria-hidden /> Back to workspace
        </Link>
        <p className="inline-flex items-center gap-1.5 text-sm text-ink-soft">
          <Printer size={15} aria-hidden />
          Use your browser&apos;s Print (Ctrl/Cmd + P) to print or save as PDF.
        </p>
      </div>

      <article className="rounded-lg border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(26,34,30,0.05)] md:p-10 print:border-0 print:p-0 print:shadow-none">
        <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">
          Louis Agent · Business Brief
        </p>
        <h1 className="mt-2 font-display text-4xl font-medium tracking-tight">{ws.title}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
          <span>Version {ws.brief.version}</span>
          <span aria-hidden>·</span>
          <span>Updated {ws.brief.updatedAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span>
          <span aria-hidden>·</span>
          <span>Information {suf}% of the core picture known</span>
          {!live && (
            <Badge tone="inferred"><FlaskConical size={12} aria-hidden /> Test mode</Badge>
          )}
        </p>
        <p className="mt-4 border-y border-line py-3 text-sm leading-relaxed text-ink-soft">
          How to read this brief: recorded facts are labelled{" "}
          <EvidenceBadge value="VERIFIED" /> — the owner said it; it has not been
          externally verified — <EvidenceBadge value="INFERRED" /> a reasoned guess
          not yet checked, or <EvidenceBadge value="UNKNOWN" /> not known yet. An
          Unknown is shown as an Unknown — never filled in with an invented number.
        </p>

        <div className="mt-2 divide-y divide-line">
          {BRIEF_SECTIONS.map((s, i) => (
            <section key={s.key} className="grid gap-1 py-5 sm:grid-cols-[3rem_1fr] print:break-inside-avoid">
              <p className="font-mono text-xs font-semibold tracking-widest text-accent">
                {String(i + 1).padStart(2, "0")}
              </p>
              <div>
                <h2 className="font-display text-xl font-semibold">{s.label}</h2>
                <p className="mt-1.5 font-display text-[16px] leading-relaxed whitespace-pre-wrap text-ink/90">
                  {sections[s.key]?.trim()
                    ? renderWithLabels(sections[s.key])
                    : <span className="text-ink-soft">Unknown — not written yet.</span>}
                </p>
              </div>
            </section>
          ))}
        </div>

        <footer className="mt-4 border-t border-line pt-4 text-xs leading-relaxed text-ink-soft">
          <p>
            This is the brief only — it does not include the consultant conversation,
            private memory notes, or support messages.
            {!live
              ? " Produced in Phase 1 test mode: generated by a structured template from recorded facts, not by a live AI; treat it as a working draft."
              : " Generated by a structured template from recorded facts; treat it as a working draft."}
          </p>
          <p className="mt-1.5">
            Louis Agent · Business Brief v{ws.brief.version} ·{" "}
            {ws.brief.updatedAt.toLocaleDateString("en-IN")}
          </p>
        </footer>
      </article>
    </div>
  );
}

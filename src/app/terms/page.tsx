import { Badge } from "@/components/ui";

const SECTIONS: [string, string][] = [
  ["Advice, not a guarantee",
   "Louis Agent gives decision support. It does not guarantee that a business will succeed, and no brief replaces talking to real customers before spending serious money."],
  ["Evidence labels are part of the deal",
   "Recorded facts in memory and briefs are labelled Stated by you (you said it; not externally verified), Inferred, or Unknown. Acting on an Unknown as if it were a fact is at your own risk — the label was there to warn you."],
  ["Recommendations are gated",
   "Recommendations appear only when enough core information is known with usable detail. Each states its reason, evidence label, and next test — no invented confidence figures. In test mode they are structured templates built from your recorded facts. You may accept them as next tests, mark them done, or dismiss them; the record stays in your workspace."],
  ["Phase 1 preview terms",
   "This is a Phase 1 test version. No payment is taken, pricing is not yet decided, and preview data may be reset. Website building, ads, and payments are not part of Phase 1."],
  ["Draft status",
   "These Terms are a draft and will go through legal review before any public launch. Material changes will be stated plainly."],
];

export default function Terms() {
  return (
    <div className="mx-auto max-w-2xl py-14">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-4xl font-medium tracking-tight">Terms</h1>
        <Badge tone="inferred">Draft</Badge>
      </div>
      <p className="mt-3 leading-relaxed text-ink-soft">
        The short version: we label what we know, we refuse to guess on your behalf, and
        the final decision is always yours.
      </p>
      <div className="mt-8 divide-y divide-line border-y border-line">
        {SECTIONS.map(([title, body], i) => (
          <section key={title} className="grid gap-1 py-5 sm:grid-cols-[3rem_1fr]">
            <p className="font-mono text-xs font-semibold tracking-widest text-accent">{String(i + 1).padStart(2, "0")}</p>
            <div>
              <h2 className="font-display text-xl font-semibold">{title}</h2>
              <p className="mt-1.5 leading-relaxed text-ink-soft">{body}</p>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

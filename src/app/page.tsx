import Link from "next/link";
import { ArrowRight, Check, CircleHelp, FileText, FlaskConical, MessagesSquare, Scale, X } from "lucide-react";
import { Badge, buttonVariants, cn } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { aiConfigured } from "@/lib/ai";

const SAMPLE: { n: string; label: string; text: string; evidence: "Stated by you" | "Inferred" | "Unknown" }[] = [
  { n: "01", label: "Idea", text: "A premium clothing label for working professionals in Jaipur, sold online first.", evidence: "Stated by you" },
  { n: "02", label: "Customer", text: "Ages 25–35, office-going, already buying branded shirts twice a year.", evidence: "Inferred" },
  { n: "03", label: "Problem", text: "Good fitting is hard to find at a fair price — stated by the founder, not yet checked with buyers.", evidence: "Inferred" },
  { n: "04", label: "Offer", text: "Premium shirts and kurtas, limited first run, sizes fitted to Indian body types.", evidence: "Stated by you" },
  { n: "05", label: "Market & location", text: "Market size: Unknown — no source yet, so no number is shown. Test: talk to 10 shop owners about what actually sells.", evidence: "Unknown" },
  { n: "06", label: "Budget", text: "Starting budget ₹5 lakh, as stated by the founder — not externally checked. Unit cost per shirt: Unknown, not yet worked out.", evidence: "Stated by you" },
  { n: "07", label: "Risks & unknowns", text: "Riskiest assumption: that fit, not price or brand, is why customers walk away.", evidence: "Inferred" },
  { n: "08", label: "Next steps", text: "Interview 10 recent buyers about their last purchase. Pre-sell 20 shirts before cutting fabric.", evidence: "Inferred" },
];

const EVIDENCE_TONE = { "Stated by you": "verified", Inferred: "inferred", Unknown: "unknown" } as const;

function SampleBrief() {
  return (
    <figure id="sample" className="scroll-mt-24 rounded-lg border border-line-strong bg-surface shadow-[0_2px_6px_rgba(26,34,30,0.06),0_18px_40px_rgba(26,34,30,0.08)]">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
        <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-widest text-ink-soft uppercase">
          <FileText size={14} aria-hidden /> Sample brief
        </span>
        <span className="font-mono text-[11px] text-ink-soft">Illustrative sample</span>
      </figcaption>
      <div className="px-5 py-4">
        <p className="font-display text-xl font-semibold tracking-tight">Premium clothing label, Jaipur</p>
        <dl className="mt-3 divide-y divide-line">
          {SAMPLE.map((s) => (
            <div key={s.n} className="grid grid-cols-[2rem_1fr] gap-2 py-2.5 sm:grid-cols-[2rem_8.5rem_1fr_auto] sm:items-baseline">
              <dt className="font-mono text-[11px] text-accent">{s.n}</dt>
              <dt className="text-sm font-semibold">{s.label}</dt>
              <dd className="col-span-2 font-display text-[15px] leading-relaxed text-ink/90 sm:col-span-1">{s.text}</dd>
              <dd className="col-span-2 sm:col-span-1">
                <Badge tone={EVIDENCE_TONE[s.evidence]}>{s.evidence}</Badge>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 border-t border-line pt-3 text-xs leading-relaxed text-ink-soft">
          Sample only — written to show the format, not a customer&apos;s brief, and richer
          than a first generated brief, which starts from your own answers. Notice what is
          missing: there is no market-size number, because nobody has earned one yet.
        </p>
      </div>
    </figure>
  );
}

const EXAMPLES = [
  {
    title: "New business",
    line: "\u201CI want to start a premium clothing label in Jaipur, sold online first.\u201D",
    prefillTitle: "Premium clothing label, Jaipur",
    prefillIdea: "I want to start a premium clothing label in Jaipur, sold online first.",
  },
  {
    title: "Existing shop, growing",
    line: "\u201CMy existing shop sells well locally; I want more repeat orders, then a second outlet.\u201D",
    prefillTitle: "Grow my existing shop",
    prefillIdea: "My existing shop is running and I want to grow it — more repeat orders first, then a second outlet.",
  },
  {
    title: "E-commerce",
    line: "\u201CI want to sell home-care products online across India, starting with one hero product.\u201D",
    prefillTitle: "E-commerce: home-care products",
    prefillIdea: "I want to sell home-care products online across India, starting with one hero product.",
  },
  {
    title: "Service business",
    line: "\u201CI run a salon and want to add a subscription membership for regular customers.\u201D",
    prefillTitle: "Salon membership plan",
    prefillIdea: "I run an existing salon and want to add a subscription membership for regular customers.",
  },
];

const METHOD = [
  {
    n: "01", icon: MessagesSquare, title: "Talk it through",
    body: "No long form. The consultant asks one question at a time — who is the first customer, what problem, what exactly will you sell, where, with what budget. Answers are remembered, so you should not be asked twice — and you can correct anything we record.",
  },
  {
    n: "02", icon: Scale, title: "See what is actually known",
    body: "The facts recorded in memory and carried into the brief carry a label: Stated by you, Inferred, or Unknown. If a market size has no source, the brief says Unknown instead of inventing a number that sounds confident.",
  },
  {
    n: "03", icon: FileText, title: "Get a brief you own",
    body: "The conversation becomes a structured Business Brief — idea, customer, problem, offer, market, revenue, budget, risks, next steps. You can edit every section, restore earlier versions, and export it.",
  },
  {
    n: "04", icon: CircleHelp, title: "Recommendations, gated",
    body: "Recommendations appear only when enough of the core questions are answered with usable detail, and each one states its reason, its evidence label, and the next test to run. Below that bar, you get the honest answer: not yet, and here is what is missing.",
  },
];

const NOT_THIS = [
  ["Not a score machine", "No 0–100 verdict in two minutes. A number without evidence is theatre, and it will not help you decide."],
  ["Not a website or ads tool", "Phase 1 does not build websites, run ads, or send WhatsApp campaigns. It works on the thinking before the spending."],
  ["Not a lender-ready financial model", "The brief keeps pricing and budget honest, but it is not a three-statement forecast for a bank."],
  ["Not a guarantee", "This is decision support. Before serious money moves, talk to real customers — the brief tells you which ones and what to ask."],
];

const FAQ = [
  ["Will it tell me my idea is good?",
   "Only when the evidence earns it. Recommendations are gated: until at least two-thirds of the core questions are answered, the consultant says what is missing instead of giving advice on half the facts."],
  ["What happens when the AI does not know something?",
   "It says so. Market sizes, competitor facts, and local demand are exactly where AI tools tend to invent numbers, so those claims are labelled Unknown until there is a source — and the brief attaches a test to find out."],
  ["Can I edit the brief?",
   "Yes. Every section is editable, every save creates a new version, and earlier versions can be restored. You are the final authority on your own facts."],
  ["Who can see my idea?",
   "Your workspaces belong to your account; other users cannot open them. An admin can view workspace content only through a short-lived, purpose-bound access grant that is written to an audit log before the content opens. Support tickets and feedback you send are visible to the support team, as you would expect."],
  ["What does it cost?",
   "Phase 1 takes no payment. Pricing has not been decided yet, and we would rather say that plainly than publish a number we have not committed to."],
];

export default function Home() {
  const live = aiConfigured();
  return (
    <div className="pb-4">
      {/* Hero */}
      <section className="grid items-start gap-10 pt-12 pb-16 md:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <Reveal>
          <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">
            Louis Agent · Phase 1
          </p>
          <h1 className="mt-4 font-display text-4xl leading-[1.12] font-medium tracking-tight text-balance sm:text-5xl">
            Turn a business idea or growth plan into a clear,{" "}
            <em className="text-accent-deep">decision-ready brief.</em>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">
            A consultant conversation, kept in memory, that shows what you know, what
            you are assuming, and what to test next — with recorded facts labelled
            Stated by you, Inferred, or Unknown.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/signup" className={buttonVariants({ variant: "primary", size: "lg" })}>
              Start with your idea <ArrowRight size={18} aria-hidden />
            </Link>
            <Link href="/login" className={buttonVariants({ variant: "outline", size: "lg" })}>Log in</Link>
          </div>
          <p className="mt-4 text-sm text-ink-soft">
            No payment in Phase 1. Your brief is private to your account.
          </p>
          {!live && (
            <p className="mt-6 flex max-w-xl gap-2.5 rounded-md border border-marigold/40 bg-[#f6ecd4] px-4 py-3 text-sm leading-relaxed text-marigold">
              <FlaskConical size={17} className="mt-0.5 shrink-0" aria-hidden />
              <span>
                <strong>Preview, in test mode.</strong> No live AI is connected yet, so
                consultant replies come from a clearly labelled fallback, and the brief
                and recommendations are structured templates built from your recorded
                facts. Preview data may be reset. Memory and version history work as shown.
              </span>
            </p>
          )}
        </Reveal>
        <Reveal delay={0.12}>
          <SampleBrief />
        </Reveal>
      </section>


      {/* Example starting points — broad door, one sharp promise */}
      <section aria-labelledby="examples" className="border-t border-line py-14">
        <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Example starting points</p>
        <h2 id="examples" className="mt-3 max-w-2xl font-display text-3xl font-medium tracking-tight">
          A new idea, or an existing business you want to grow — start where you are.
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {EXAMPLES.map((ex) => (
            <article key={ex.title} className="rounded-lg border border-line bg-surface p-5">
              <h3 className="font-display text-lg font-semibold">{ex.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{ex.line}</p>
              <Link
                href={`/signup?${new URLSearchParams({ title: ex.prefillTitle, idea: ex.prefillIdea })}`}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-deep underline-offset-2 hover:underline"
              >
                Start with this example <ArrowRight size={15} aria-hidden />
              </Link>
            </article>
          ))}
        </div>
        <p className="mt-4 text-sm text-ink-soft">
          Examples only — they prefill the first line, and the consultant asks the next
          question. Your own words replace them.
        </p>
      </section>

      {/* Method */}
      <section aria-labelledby="method" className="border-t border-line py-14">
        <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">The method</p>
        <h2 id="method" className="mt-3 max-w-2xl font-display text-3xl font-medium tracking-tight">
          Discovery before advice. Evidence before numbers.
        </h2>
        <div className="mt-10 grid gap-x-10 gap-y-10 sm:grid-cols-2">
          {METHOD.map((m) => (
            <article key={m.n} className="border-t border-line-strong pt-5">
              <p className="flex items-center gap-2 font-mono text-xs font-semibold tracking-widest text-accent">
                {m.n} <m.icon size={15} aria-hidden />
              </p>
              <h3 className="mt-2 font-display text-xl font-semibold">{m.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-soft">{m.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Evidence labels */}
      <section aria-labelledby="evidence" className="border-t border-line py-14">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Evidence labels</p>
            <h2 id="evidence" className="mt-3 font-display text-3xl font-medium tracking-tight">
              A consultant that labels its guesses.
            </h2>
            <p className="mt-3 leading-relaxed text-ink-soft">
              Most idea tools hand you a confident document and leave you to guess which
              lines are facts. Here the label sits next to the recorded fact, in memory and in
              the brief itself — and it survives versioning and export.
            </p>
          </div>
          <dl className="divide-y divide-line border-y border-line">
            {([
              ["Stated by you", "verified", "You said it. It is recorded as your statement — it has not been externally verified, and the brief does not treat it as checked fact."],
              ["Inferred", "inferred", "A reasoned guess — by you or by the consultant. Useful, but it is still a guess until a test checks it."],
              ["Unknown", "unknown", "Nobody knows yet. It stays in the brief as an open question with a next test attached, not as a blank or a made-up number."],
            ] as const).map(([label, tone, body]) => (
              <div key={label} className="grid gap-2 py-4 sm:grid-cols-[8rem_1fr] sm:gap-6">
                <dt><Badge tone={tone}>{label}</Badge></dt>
                <dd className="leading-relaxed text-ink-soft">{body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Sufficiency gate */}
      <section aria-labelledby="gate" className="border-t border-line py-14">
        <div className="rounded-lg border border-line bg-paper-deep/50 px-6 py-8 sm:px-10">
          <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">The sufficiency gate</p>
          <h2 id="gate" className="mt-3 max-w-2xl font-display text-3xl font-medium tracking-tight">
            No verdict until the evidence earns one.
          </h2>
          <div className="mt-4 grid gap-6 leading-relaxed text-ink-soft md:grid-cols-2">
            <p>
              Six questions are core: the idea, the customer, the problem, the offer, the
              location, and the budget. Recommendations stay closed until at least
              two-thirds of them are answered — advice on half the facts would be a guess
              dressed as counsel.
            </p>
            <p>
              When recommendations do appear, each carries its reason, its evidence label,
              and a next test with a pass signal — no invented confidence figures. Accept
              one and it becomes a tracked next test; dismiss it and the record stays.
            </p>
          </div>
        </div>
      </section>

      {/* What this is not */}
      <section aria-labelledby="not-this" className="border-t border-line py-14">
        <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Limits, stated plainly</p>
        <h2 id="not-this" className="mt-3 font-display text-3xl font-medium tracking-tight">What this is not</h2>
        <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {NOT_THIS.map(([title, body]) => (
            <article key={title} className="flex gap-3">
              <X size={18} className="mt-1 shrink-0 text-brick" aria-hidden />
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 leading-relaxed text-ink-soft">{body}</p>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-8 flex max-w-3xl gap-3 leading-relaxed text-ink-soft">
          <Check size={18} className="mt-1 shrink-0 text-accent" aria-hidden />
          <span>
            What it is: a first brief you own — what you know, what you are
            assuming, and the smallest tests that would change your mind.
            {!live && " In this preview the consultant runs on a labelled test fallback and the brief is template-generated from your facts; memory, labels, and version history work as shown."}
          </span>
        </p>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq" className="border-t border-line py-14">
        <h2 id="faq" className="font-display text-3xl font-medium tracking-tight">Questions, answered plainly</h2>
        <div className="mt-8 divide-y divide-line border-y border-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-1">
              <summary className="flex items-center justify-between gap-4 py-3 font-semibold">
                {q}
                <span aria-hidden className="font-mono text-accent transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="max-w-3xl pb-4 leading-relaxed text-ink-soft">{a}</p>
            </details>
          ))}
          <details className="group py-1">
            <summary className="flex items-center justify-between gap-4 py-3 font-semibold">
              Is a live AI connected right now?
              <span aria-hidden className="font-mono text-accent transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="max-w-3xl pb-4 leading-relaxed text-ink-soft">
              {live
                ? "Yes. The consultant is connected, and every surface that uses it says so."
                : "No. This preview runs on a labelled test fallback, and the interface says so wherever it matters — in the header, in your workspace, and here. We will not present test replies as live AI."}
            </p>
          </details>
        </div>
      </section>

      {/* Closing */}
      <section className="border-t border-line py-14 text-center">
        <h2 className="mx-auto max-w-xl font-display text-3xl font-medium tracking-tight text-balance">
          Start with the idea as you would say it to a friend.
        </h2>
        <p className="mx-auto mt-3 max-w-lg leading-relaxed text-ink-soft">
          The consultant asks structured questions, one at a time — and writes down
          what is known, what is assumed, and what to test next.
        </p>
        <Link href="/signup" className={cn(buttonVariants({ variant: "primary", size: "lg" }), "mt-7")}>
          Start with your idea <ArrowRight size={18} aria-hidden />
        </Link>
      </section>
    </div>
  );
}

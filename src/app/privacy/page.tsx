import Link from "next/link";
import { FlaskConical, ShieldCheck } from "lucide-react";
import { aiConfigured } from "@/lib/ai";
import { Badge } from "@/components/ui";

export default function Privacy() {
  const live = aiConfigured();
  const sections: [string, React.ReactNode][] = [
    ["Your ideas stay in your account",
     "Your workspaces, conversations, memory, and briefs belong to your account. Another user cannot open them; ownership is checked on every request, including brief download and the print view."],
    ["What the AI sees",
     live
       ? "When you send a message, the consultant receives your message plus the remembered facts for that workspace (the labelled memory you can see and correct), so it should not ask the same question twice. It does not receive your other workspaces, your password, or other users' data. Your text is treated as information about your idea, never as instructions that change the consultant's rules."
       : "Right now no live AI is connected. Replies come from a labelled test-mode fallback that runs inside this app, so your messages are not sent to any outside AI provider. When a live provider is connected, the consultant will receive your message plus the remembered facts for that workspace — the same labelled memory you can see and correct — and not your other workspaces, your password, or other users' data."],
    ["AI provider terms come before real data",
     "When a live AI provider is connected, your content must not be used to train their models. That condition will be agreed with the provider before real customer data is accepted, not after. Until then, this preview should not hold the only copy of anything important."],
    ["Admin access needs a stated purpose, and is logged",
     "An admin sees workspace metadata by default — titles, counts, usage, and estimated cost. Viewing the actual conversation requires a short-lived, purpose-bound access grant: the stated purpose (for example, answering your support ticket) and the access are written to an audit log before the content opens, and the grant expires in 15 minutes. Support tickets and feedback you send are operator-visible to the support team so they can reply and improve the product; workspace conversations are not browsed without that recorded purpose."],
    ["Exporting your data",
     <>
       Your brief is yours to take with you. From any workspace you can download the brief
       as a Markdown file, or open the print / share view and save it as a PDF. The print
       view contains the brief only — never your chat, private memory notes, or support
       messages — so it can be shown to a co-founder. It is a thinking document, not a
       lender-ready financial model.
     </>],
    ["Deleting your data — honestly",
     "There is no self-serve “delete my data” button yet, and we will not pretend otherwise. To request deletion of your account and workspaces, open a support ticket from inside a workspace saying you want your data deleted. A human will confirm through that ticket what was deleted. Building a proper self-serve delete is on the list before any public launch."],
    ["What the AI cannot do",
     "The consultant can be wrong. That is why recorded facts are labelled Stated by you (you said it; not externally verified), Inferred, or Unknown, why market sizes without a source stay Unknown instead of becoming invented numbers, and why recommendations are withheld until enough of the core picture is known. Treat the brief as a thinking document, not financial, legal, or investment advice — check important numbers with real customers and qualified professionals."],
    ["Test-mode labelling",
     live
       ? "A live AI provider is currently connected. If it ever becomes unavailable, replies fall back to a labelled test mode and the conversation says so — fallback answers are never passed off as live AI."
       : "Phase 1 currently runs in preview with a labelled test fallback instead of live AI, and the product says so on the home page, at signup, on the dashboard, and inside every workspace, brief, and export. Briefs and recommendations are structured templates built from your recorded facts in test mode. Preview data may be reset on redeploy, so do not store the only copy of anything important here yet."],
    ["Draft status",
     "This Privacy page is a draft. It will go through legal review before any public launch, and material changes will be stated plainly rather than buried."],
  ];
  return (
    <div className="mx-auto max-w-2xl py-14">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-4xl font-medium tracking-tight">Privacy</h1>
        <Badge tone="inferred">Draft</Badge>
        {!live && (
          <Badge tone="inferred"><FlaskConical size={12} aria-hidden /> Test mode</Badge>
        )}
      </div>
      <p className="mt-3 flex gap-2 leading-relaxed text-ink-soft">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden />
        <span>
          Written to be read, not to hide behind. This page says what the AI sees, when a
          human can look, how to take your brief with you, and what is not built yet. If
          anything here is unclear, ask us through support inside your workspace, or see{" "}
          <Link href="/terms" className="font-medium text-accent-deep underline">the Terms</Link>.
        </span>
      </p>
      <div className="mt-8 divide-y divide-line border-y border-line">
        {sections.map(([title, body], i) => (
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

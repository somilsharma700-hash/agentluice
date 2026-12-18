import Link from "next/link";
import { signupAction } from "@/lib/actions";
import { FlaskConical } from "lucide-react";
import { Notice, inputCls, btnCls, Card } from "@/components/ui";
import { aiConfigured } from "@/lib/ai";

export default async function Signup({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md py-14">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Louis Agent · Phase 1</p>
      <h1 className="mt-3 font-display text-3xl font-medium tracking-tight">Start with your idea</h1>
      <p className="mt-2 leading-relaxed text-ink-soft">
        Create an account, describe the idea or growth plan in a line or two, and the
        consultant takes it from there. No payment in Phase 1.
      </p>
      {!aiConfigured() && (
        <p className="mt-4 flex gap-2.5 rounded-md border border-marigold/40 bg-[#f6ecd4] px-4 py-3 text-sm leading-relaxed text-marigold">
          <FlaskConical size={17} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            <strong>Test mode.</strong> No live AI is connected yet — replies come from a
            labelled fallback, and briefs are template-generated from your facts.
            Preview data may be reset.
          </span>
        </p>
      )}
      {sp.error && <div className="mt-5"><Notice tone="err">{sp.error}</Notice></div>}
      <Card className="mt-5">
        <form action={signupAction} className="space-y-4 p-6">
          <input type="hidden" name="title" value={(sp.title ?? "").slice(0, 120)} />
          <input type="hidden" name="idea" value={(sp.idea ?? "").slice(0, 1000)} />
          <div>
            <label htmlFor="signup-name" className="block text-sm font-semibold">Your name</label>
            <input id="signup-name" name="name" required autoComplete="name" className={`${inputCls} mt-1.5`} placeholder="Full name" />
          </div>
          <div>
            <label htmlFor="signup-email" className="block text-sm font-semibold">Email</label>
            <input id="signup-email" name="email" type="email" required autoComplete="email" className={`${inputCls} mt-1.5`} placeholder="you@example.com" />
          </div>
          <div>
            <label htmlFor="signup-password" className="block text-sm font-semibold">Password</label>
            <input id="signup-password" name="password" type="password" required minLength={8} autoComplete="new-password" aria-describedby="signup-password-hint" className={`${inputCls} mt-1.5`} />
            <p id="signup-password-hint" className="mt-1.5 text-xs text-ink-soft">At least 8 characters.</p>
          </div>
          <button className={`${btnCls} w-full py-3`}>Create account</button>
        </form>
      </Card>
      <p className="mt-4 text-sm text-ink-soft">
        Already have an account? <Link href="/login" className="font-semibold text-accent-deep underline-offset-2 hover:underline">Log in</Link>
      </p>
    </div>
  );
}

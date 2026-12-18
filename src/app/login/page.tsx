import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { loginAction } from "@/lib/actions";
import { Notice, inputCls, btnCls, Card } from "@/components/ui";
import { aiConfigured } from "@/lib/ai";

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md py-14">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Louis Agent · Phase 1</p>
      <h1 className="mt-3 font-display text-3xl font-medium tracking-tight">Welcome back</h1>
      <p className="mt-2 text-ink-soft">Log in to pick up your ideas and briefs where you left them.</p>
      <div className="mt-5 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.reset && <Notice>Your password has been changed. Log in with the new one.</Notice>}
      </div>
      <Card className="mt-5">
        <form action={loginAction} className="space-y-4 p-6">
          <div>
            <label htmlFor="login-email" className="block text-sm font-semibold">Email</label>
            <input id="login-email" name="email" type="email" required autoComplete="email" className={`${inputCls} mt-1.5`} placeholder="you@example.com" />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-sm font-semibold">Password</label>
            <input id="login-password" name="password" type="password" required autoComplete="current-password" className={`${inputCls} mt-1.5`} />
          </div>
          <button className={`${btnCls} w-full py-3`}>Log in</button>
          <p className="text-sm text-ink-soft">
            <Link href="/forgot" className="font-semibold text-accent-deep underline-offset-2 hover:underline">Forgot your password?</Link>
          </p>
        </form>
      </Card>
      <p className="mt-4 text-sm text-ink-soft">
        No account yet? <Link href="/signup" className="font-semibold text-accent-deep underline-offset-2 hover:underline">Start with your idea</Link>
      </p>
      {!aiConfigured() && (
        <div className="mt-6 rounded-lg border border-dashed border-line-strong bg-paper-deep/50 p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold">
            <FlaskConical size={15} className="text-marigold" aria-hidden /> Demo login (labelled demo account, test mode)
          </p>
          <p className="mt-1.5 font-mono text-[13px] leading-relaxed text-ink-soft">
            Demo user: demo@louisagent.in / Demo@12345
          </p>
          <p className="mt-1.5 text-ink-soft">
            The demo account holds demo data only. Preview data may be reset.
          </p>
        </div>
      )}
    </div>
  );
}

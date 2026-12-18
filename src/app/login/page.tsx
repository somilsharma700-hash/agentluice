import Link from "next/link";
import { loginAction } from "@/lib/actions";
import { safeNext } from "@/lib/auth";
import { SubmitButton } from "@/components/client-bits";
import { Notice, inputCls, Card } from "@/components/ui";

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md py-14">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Louis Agent</p>
      <h1 className="mt-3 font-display text-3xl font-medium tracking-tight">Welcome back</h1>
      <p className="mt-2 text-ink-soft">Log in to your dashboard — domain, website builder and your services.</p>
      <div className="mt-5 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.reset && <Notice>Your password has been changed. Log in with the new one.</Notice>}
      </div>
      <Card className="mt-5">
        <form action={loginAction} className="space-y-4 p-6">
          <input type="hidden" name="next" value={safeNext(sp.next)} />
          <div>
            <label htmlFor="login-email" className="block text-sm font-semibold">Email</label>
            <input id="login-email" name="email" type="email" required autoComplete="email" className={`${inputCls} mt-1.5`} placeholder="you@example.com" />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-sm font-semibold">Password</label>
            <input id="login-password" name="password" type="password" required autoComplete="current-password" className={`${inputCls} mt-1.5`} />
          </div>
          <SubmitButton className="w-full py-3" pendingLabel="Logging in…">Log in</SubmitButton>
          <p className="text-sm text-ink-soft">
            <Link href="/forgot" className="font-semibold text-accent-deep underline-offset-2 hover:underline">Forgot your password?</Link>
          </p>
        </form>
      </Card>
      <p className="mt-4 text-sm text-ink-soft">
        No account yet? <Link href={safeNext(sp.next) ? `/signup?next=${encodeURIComponent(safeNext(sp.next))}` : "/signup"} className="font-semibold text-accent-deep underline-offset-2 hover:underline">Get started</Link>
      </p>
    </div>
  );
}

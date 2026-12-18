import Link from "next/link";
import { signupAction } from "@/lib/actions";
import { Notice, inputCls, Card } from "@/components/ui";
import { safeNext } from "@/lib/auth";
import { SubmitButton } from "@/components/client-bits";

export default async function Signup({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md py-14">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Louis Agent</p>
      <h1 className="mt-3 font-display text-3xl font-medium tracking-tight">Get started</h1>
      <p className="mt-2 leading-relaxed text-ink-soft">
        Create an account, choose a plan, set up your domain and build your website
        from a template.
      </p>
      {sp.error && <div className="mt-5"><Notice tone="err">{sp.error}</Notice></div>}
      <Card className="mt-5">
        <form action={signupAction} className="space-y-4 p-6">
          <input type="hidden" name="next" value={safeNext(sp.next)} />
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
          <SubmitButton className="w-full py-3" pendingLabel="Creating account…">Create account</SubmitButton>
          <p className="text-xs leading-relaxed text-ink-soft">By creating an account you agree to our <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy policy</Link>.</p>
        </form>
      </Card>
      <p className="mt-4 text-sm text-ink-soft">
        Already have an account? <Link href={safeNext(sp.next) ? `/login?next=${encodeURIComponent(safeNext(sp.next))}` : "/login"} className="font-semibold text-accent-deep underline-offset-2 hover:underline">Log in</Link>
      </p>
    </div>
  );
}

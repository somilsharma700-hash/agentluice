import Link from "next/link";
import { forgotAction } from "@/lib/actions";
import { Notice, inputCls, btnCls, Card } from "@/components/ui";

export default async function Forgot({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md py-14">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Louis Agent · Phase 1</p>
      <h1 className="mt-3 font-display text-3xl font-medium tracking-tight">Forgot your password?</h1>
      <p className="mt-2 leading-relaxed text-ink-soft">
        Enter the email on your account and we will create a reset link. Email
        delivery is not connected in this preview yet.
      </p>
      <div className="mt-5 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.sent && (
          <Notice>
            If that email has an account, a reset link has been created. Because email
            delivery is not connected in this preview, a local test link may be shown
            below in local testing only — it is never shown on a deployed site.
          </Notice>
        )}
        {sp.dev && (
          <Notice tone="warn">
            Local test reset link (local testing only): <Link className="font-mono break-all underline" href={sp.dev}>{sp.dev}</Link>
          </Notice>
        )}
      </div>
      <Card className="mt-5">
        <form action={forgotAction} className="space-y-4 p-6">
          <div>
            <label htmlFor="forgot-email" className="block text-sm font-semibold">Email</label>
            <input id="forgot-email" name="email" type="email" required autoComplete="email" className={`${inputCls} mt-1.5`} placeholder="you@example.com" />
          </div>
          <button className={`${btnCls} w-full py-3`}>Create reset link</button>
        </form>
      </Card>
      <p className="mt-4 text-sm text-ink-soft">
        Remembered it? <Link href="/login" className="font-semibold text-accent-deep underline-offset-2 hover:underline">Back to log in</Link>
      </p>
    </div>
  );
}

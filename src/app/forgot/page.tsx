import Link from "next/link";
import { forgotAction } from "@/lib/actions";
import { HONEST } from "@/lib/status";
import { emailConfigured } from "@/lib/integrations";
import { Notice, inputCls, Card, buttonVariants } from "@/components/ui";
import { SubmitButton } from "@/components/client-bits";

export default async function Forgot({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const emailOn = emailConfigured();
  // Dev reset link: rendered only for a well-formed local reset path AND
  // only when the local-dev flag is on. A crafted ?dev= URL can never turn
  // this page into a phishing link on a deployed site.
  const devAllowed =
    !process.env.VERCEL && !process.env.VERCEL_ENV && process.env.ALLOW_DEV_RESET_LINK === "1";
  const devLink = devAllowed && /^\/reset\/[a-f0-9]{64}$/.test(sp.dev ?? "") ? sp.dev : "";
  return (
    <div className="mx-auto max-w-md py-14">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Louis Agent</p>
      <h1 className="mt-3 font-display text-3xl font-medium tracking-tight">Forgot your password?</h1>
      {emailOn ? (
        <p className="mt-2 leading-relaxed text-ink-soft">
          Enter the email on your account and we will send you a reset link.
        </p>
      ) : (
        <p className="mt-2 leading-relaxed text-ink-soft">{HONEST.forgot}</p>
      )}
      <div className="mt-5 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.sent && emailOn && (
          <Notice>If that email has an account, a reset link is on its way. It works for one hour.</Notice>
        )}
        {sp.sent && !emailOn && (
          <Notice>Request noted. Please contact support and we will help you regain access.</Notice>
        )}
        {devLink && (
          <Notice tone="warn">
            Reset link: <Link className="font-mono break-all underline" href={devLink}>{devLink}</Link>
          </Notice>
        )}
      </div>
      {emailOn ? (
        <Card className="mt-5">
          <form action={forgotAction} className="space-y-4 p-6">
            <div>
              <label htmlFor="forgot-email" className="block text-sm font-semibold">Email</label>
              <input id="forgot-email" name="email" type="email" required autoComplete="email" className={`${inputCls} mt-1.5`} placeholder="you@example.com" />
            </div>
            <SubmitButton className="w-full py-3" pendingLabel="Sending…">Send reset link</SubmitButton>
          </form>
        </Card>
      ) : (
        <div className="mt-5 space-y-3">
          <Link href="/contact" className={`${buttonVariants({ size: "lg" })} w-full`}>Contact support</Link>
          <Card className="p-6">
            <form action={forgotAction} className="space-y-4">
              <div>
                <label htmlFor="forgot-email" className="block text-sm font-semibold">Your account email</label>
                <input id="forgot-email" name="email" type="email" required autoComplete="email" className={`${inputCls} mt-1.5`} placeholder="you@example.com" />
              </div>
              <SubmitButton className="w-full py-3" pendingLabel="Sending…">Request help regaining access</SubmitButton>
            </form>
          </Card>
        </div>
      )}
      <p className="mt-4 text-sm text-ink-soft">
        Remembered it? <Link href="/login" className="font-semibold text-accent-deep underline-offset-2 hover:underline">Back to log in</Link>
      </p>
    </div>
  );
}

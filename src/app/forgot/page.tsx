import Link from "next/link";
import { forgotAction } from "@/lib/actions";
import { HONEST } from "@/lib/status";
import { emailConfigured } from "@/lib/integrations";
import { Notice, buttonVariants } from "@/components/ui";
import { SubmitButton } from "@/components/client-bits";
export const metadata = { title: "Forgot password — AgentLuice", robots: { index: false, follow: false } };
const pillCls = "w-full rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-base text-ink shadow-[inset_0_1px_2px_rgba(15,23,42,.04)] transition placeholder:text-ink-faint";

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
    <div className="mx-auto grid max-w-4xl gap-5 py-5 lg:py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-stretch">
      <aside className="band-ink relative hidden overflow-hidden rounded-2xl p-6 lg:flex lg:flex-col">
        <p className="font-display text-[22px] font-semibold tracking-tight">
          Agent<span className="text-mint">Luice</span>
        </p>
        <div className="mt-auto">
          <p className="display-md max-w-sm text-paper-band">
            Your website, WhatsApp, social media and ads — managed from one dashboard.
          </p>
          <ul className="mt-4 space-y-2 border-t border-white/15 pt-4 text-sm">
            {[
              "Template-first website builder",
              "Domain setup, in your name",
              "Orders, invoices and support in one place",
            ].map((x) => (
              <li key={x} className="flex items-center gap-2.5 text-paper-soft">
                <span aria-hidden className="h-1 w-1 shrink-0 rounded-full bg-mint" />{x}
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-6 font-mono text-[11px] tracking-[0.18em] text-paper-faint uppercase">AgentLuice</p>
      </aside>
      <div className="rise mx-auto w-full max-w-md self-center lg:max-w-none">
        <p className="eyebrow">Password</p>
      <h1 className="display-md mt-2">Forgot your password?</h1>
      {emailOn ? (
        <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
          Enter the email on your account and we will send you a reset link.
        </p>
      ) : (
        <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{HONEST.forgot}</p>
      )}
      <div className="mt-3 space-y-2">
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
        <section className="panel mt-4">
          <form action={forgotAction} className="space-y-3.5 p-5">
            <div>
              <label htmlFor="forgot-email" className="block text-[13px] font-semibold">Email</label>
              <input id="forgot-email" name="email" type="email" required autoComplete="email" className={`${pillCls} mt-1.5`} placeholder="you@example.com" />
            </div>
            <SubmitButton className="w-full py-2.5" pendingLabel="Sending…">Send reset link</SubmitButton>
          </form>
        </section>
      ) : (
        <div className="mt-3 space-y-2">
          <section className="panel p-5">
            <form action={forgotAction} className="space-y-4">
              <div>
                <label htmlFor="forgot-email" className="block text-[13px] font-semibold">Your account email</label>
                <input id="forgot-email" name="email" type="email" required autoComplete="email" className={`${pillCls} mt-1.5`} placeholder="you@example.com" />
              </div>
              <SubmitButton className="w-full py-2.5" pendingLabel="Sending…">Request help regaining access</SubmitButton>
            </form>
            <p className="mt-4 text-sm text-ink-soft">No access to that email? <Link href="/contact" className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">Contact support</Link></p>
          </section>
        </div>
      )}
      <p className="mt-4 text-sm text-ink-soft">
        Remembered it? <Link href="/login" className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">Back to log in</Link>
      </p>
      </div>
    </div>
  );
}

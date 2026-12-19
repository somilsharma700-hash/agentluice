import Link from "next/link";
import { signupAction } from "@/lib/actions";
import { Notice } from "@/components/ui";
import { safeNext } from "@/lib/auth";
import { SubmitButton } from "@/components/client-bits";
import { PasswordField } from "../login/password-field";
const pillCls = "w-full rounded-full border border-line-strong bg-surface px-5 py-3 text-base text-ink shadow-[inset_0_1px_2px_rgba(22,33,28,.04)] transition placeholder:text-ink-faint";

export default async function Signup({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  // Place the server error on the field it belongs to; anything we cannot
  // attribute (rate limits) stays as a banner. The duplicate-account error
  // stays generic on purpose and attaches to email without confirming it.
  const nameError = sp.error && /enter your name/i.test(sp.error) ? sp.error : undefined;
  const passwordError = sp.error && /password of at least/i.test(sp.error) ? sp.error : undefined;
  const emailError = sp.error && /valid email|could not create/i.test(sp.error) ? sp.error : undefined;
  const bannerError = sp.error && !nameError && !passwordError && !emailError ? sp.error : undefined;
  return (
    <div className="mx-auto grid max-w-5xl gap-6 py-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-stretch">
      <aside className="band-ink relative hidden overflow-hidden rounded-2xl p-8 lg:flex lg:flex-col">
        <p className="font-display text-[22px] font-semibold tracking-tight">
          Louis<span className="text-mint"> Agent</span>
        </p>
        <div className="mt-auto">
          <p className="display-md max-w-sm text-paper-band">
            Your website, WhatsApp, social media and ads — managed from one dashboard.
          </p>
          <ul className="mt-6 space-y-2.5 border-t border-white/15 pt-6 text-sm">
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
        <p className="mt-10 font-mono text-[11px] tracking-[0.18em] text-paper-faint uppercase">Louis Agent</p>
      </aside>
      <div className="rise mx-auto w-full max-w-md self-center lg:max-w-none">
        <p className="eyebrow">Get started</p>
      <h1 className="display-md mt-3">Get started</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
        Create an account, choose a plan, set up your domain and build your website
        from a template.
      </p>
      {bannerError && <div className="mt-5"><Notice tone="err">{bannerError}</Notice></div>}
      <section className="panel mt-6">
        <form action={signupAction} className="space-y-4 p-6">
          <input type="hidden" name="next" value={safeNext(sp.next)} />
          <div>
            <label htmlFor="signup-name" className="block text-[13px] font-semibold">Your name</label>
            <input id="signup-name" name="name" required minLength={2} maxLength={80} autoComplete="name"
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? "signup-name-error" : undefined}
              className={`${pillCls} mt-1.5 ${nameError ? "border-brick" : ""}`} placeholder="Full name" />
            {nameError && <p id="signup-name-error" role="alert" className="mt-1.5 text-[13px] font-medium text-brick">{nameError}</p>}
          </div>
          <div>
            <label htmlFor="signup-email" className="block text-[13px] font-semibold">Email</label>
            <input id="signup-email" name="email" type="email" required autoComplete="email"
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? "signup-email-error" : undefined}
              maxLength={160}
              className={`${pillCls} mt-1.5 ${emailError ? "border-brick" : ""}`} placeholder="you@example.com" />
            {emailError && <p id="signup-email-error" role="alert" className="mt-1.5 text-[13px] font-medium text-brick">{emailError}</p>}
          </div>
          <PasswordField id="signup-password" name="password" label="Password"
            autoComplete="new-password" minLength={8}
            hint="At least 8 characters." error={passwordError} />
          <SubmitButton className="w-full rounded-full py-3" pendingLabel="Creating account…">Create account</SubmitButton>
          <p className="text-xs leading-relaxed text-ink-soft">By creating an account you agree to our <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy policy</Link>.</p>
        </form>
      </section>
      <p className="mt-4 text-sm text-ink-soft">
        Already have an account? <Link href={safeNext(sp.next) ? `/login?next=${encodeURIComponent(safeNext(sp.next))}` : "/login"} className="font-semibold text-accent-deep underline-offset-2 hover:underline">Log in</Link>
      </p>
      </div>
    </div>
  );
}

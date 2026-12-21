import Link from "next/link";
import { loginAction } from "@/lib/actions";
import { safeNext } from "@/lib/auth";
import { SubmitButton } from "@/components/client-bits";
import { Notice } from "@/components/ui";
import { PasswordField } from "./password-field";
import { EasyLogin } from "@/components/easy-login";
import { googleConfigured } from "@/lib/easy-auth";
export const metadata = { title: "Log in — AgentLuice", robots: { index: false, follow: false } };
const pillCls = "w-full rounded-xl border border-line-strong bg-surface px-5 py-3 text-base text-ink shadow-field transition placeholder:text-ink-faint";

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  // Field-level placement of the server error. Credential failures stay
  // deliberately generic (never reveal whether the email exists), so they
  // attach to the password field; rate-limit errors stay as a banner.
  const credentialError = sp.error && /incorrect/i.test(sp.error) ? sp.error : undefined;
  const bannerError = sp.error && !credentialError ? sp.error : undefined;
  return (
    <div className="mx-auto grid max-w-5xl gap-6 py-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-stretch">
      <aside className="band-ink pub-auth relative hidden overflow-hidden p-8 lg:flex lg:flex-col">
        <p className="font-display text-2xl font-semibold tracking-tight">
          Agent<span className="text-accent-border">Luice</span>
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
                <span aria-hidden className="h-1 w-1 shrink-0 rounded-full bg-accent-border" />{x}
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-10 font-mono text-micro tracking-[0.18em] text-paper-faint uppercase">AgentLuice</p>
      </aside>
      <div className="rise mx-auto w-full max-w-md self-center lg:max-w-none">
        <p className="eyebrow">Log in</p>
      <h1 className="display-md mt-3">Welcome back</h1>
      <p className="mt-2 text-body leading-relaxed text-ink-soft">Log in to your dashboard — domain, website builder and your services.</p>
      <div className="mt-5 space-y-3">
        {bannerError && <Notice tone="err">{bannerError}</Notice>}
        {sp.reset && <Notice>Your password has been changed. Log in with the new one.</Notice>}
      </div>
      <div className="mt-6"><EasyLogin google={googleConfigured()} next={safeNext(sp.next)} />
      <p className="my-4 flex items-center gap-3 text-xs text-ink-faint"><span className="h-px flex-1 bg-line"/>or log in with email<span className="h-px flex-1 bg-line"/></p></div>
      <section className="pub-card">
        <form action={loginAction} className="space-y-4 p-6">
          <input type="hidden" name="next" value={safeNext(sp.next)} />
          <div>
            <label htmlFor="login-email" className="block text-note font-semibold">Email</label>
            <input id="login-email" name="email" type="email" required defaultValue={sp.email && /^[^\s@]+@[^\s@]+$/.test(sp.email) ? sp.email.slice(0, 120) : undefined} autoComplete="username" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              aria-invalid={credentialError ? true : undefined}
              aria-describedby={credentialError ? "login-password-error" : undefined}
              className={`${pillCls} mt-1.5 ${credentialError ? "border-danger" : ""}`} placeholder="you@example.com" />
          </div>
          <PasswordField id="login-password" name="password" label="Password"
            autoComplete="current-password" error={credentialError} />
          <label className="flex items-center gap-2.5 text-sm text-ink-soft">
            <input id="remember-me" type="checkbox" name="remember" defaultChecked className="h-4 w-4 accent-accent" />
            Keep me logged in on this device
          </label>
          <SubmitButton className="w-full rounded-full py-3" pendingLabel="Logging in…">Log in</SubmitButton>
          <p className="text-sm text-ink-soft">
            <Link href="/forgot" className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">Forgot your password?</Link>
          </p>
        </form>
      </section>
      <p className="mt-4 text-sm text-ink-soft">
        No account yet? <Link href={safeNext(sp.next) ? `/signup?next=${encodeURIComponent(safeNext(sp.next))}` : "/signup"} className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">Get started</Link>
      </p>
      </div>
    </div>
  );
}
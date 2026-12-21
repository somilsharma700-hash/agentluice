import Link from "next/link";
import { loginAction } from "@/lib/actions";
import { safeNext } from "@/lib/auth";
import { SubmitButton } from "@/components/client-bits";
import { PasswordField } from "./password-field";
import { EasyLogin } from "@/components/easy-login";
import { googleConfigured } from "@/lib/easy-auth";
export const metadata = { title: "Log in — AgentLuice", robots: { index: false, follow: false } };
const pillCls = "w-full rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-base text-ink shadow-field transition placeholder:text-ink-faint";

/* One-line compact banner: short copy + tight padding so an error never
   pushes the password field off the first screen. */
function Banner({ tone, children }: { tone: "err" | "ok"; children: React.ReactNode }) {
  return (
    <p role={tone === "err" ? "alert" : "status"}
      className={`rounded-xl border px-3.5 py-2 text-note leading-snug font-medium ${
        tone === "err" ? "border-danger/40 bg-danger-soft text-danger" : "border-success/40 bg-success-soft text-success"
      }`}>
      {children}
    </p>
  );
}

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  // Field-level placement of the server error. Credential failures stay
  // deliberately generic (never reveal whether the email exists), so they
  // attach to the password field; rate-limit errors stay as a banner.
  const credentialError = sp.error && /incorrect/i.test(sp.error) ? sp.error : undefined;
  const bannerError = sp.error && !credentialError
    ? (/too many/i.test(sp.error) ? "Too many attempts — try again in 15 minutes." : sp.error)
    : undefined;
  return (
    /* One screen, no scroll: compact rhythm, and on lg the whole block is
       centred in the viewport height left under the 65px auth topbar.
       The navy panel keeps its natural height (centred beside the form)
       instead of stretching into a tall empty slab. */
    <div className="mx-auto grid w-full max-w-4xl items-center gap-6 py-4 sm:py-6 lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:gap-10 lg:py-6 [@media(max-height:700px)]:py-3">
      {/* Proof panel fills the form's height (stretch, not a tall empty
          slab): services, an example dashboard read, then the rules.
          Hidden on short viewports' mock so one-screen fit holds. */}
      <aside className="band-ink pub-auth relative hidden overflow-hidden p-8 lg:flex lg:flex-col lg:self-stretch">
        <p className="font-display text-2xl font-semibold tracking-tight">
          Agent<span className="text-accent-border">Luice</span>
        </p>
        <p className="display-lg mt-6 max-w-sm text-paper-band">
          Your website, WhatsApp, social media and ads — managed from one dashboard.
        </p>
        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Services">
          {["Website", "WhatsApp", "Social media", "Ads", "Google & AI listing"].map((x) => (
            <li key={x} className="rounded-full border border-white/25 px-3 py-1 text-xs font-medium text-paper-soft">{x}</li>
          ))}
        </ul>
        <div className="mt-6 rounded-2xl border border-white/15 bg-white/5 p-4 [@media(max-height:760px)]:hidden" aria-label="Example dashboard">
          <p className="font-mono text-micro tracking-[0.18em] text-paper-faint uppercase">Example dashboard</p>
          <ul className="mt-3 space-y-2 text-sm">
            {[["Website", "Active", true], ["WhatsApp", "Upgrade", false], ["Social media", "Upgrade", false], ["Ads", "Upgrade", false]].map(([name, state, on]) => (
              <li key={name as string} className="flex items-center justify-between gap-3">
                <span className="text-paper-soft">{name}</span>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${on ? "bg-success-soft text-success" : "border border-white/20 text-paper-soft"}`}>
                  {on ? <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-success" /> : null}{state}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <ul className="mt-auto space-y-2.5 border-t border-white/15 pt-5 text-sm">
          {[
            "You approve before anything goes live",
            "Domain setup, in your name",
            "Orders, invoices and support in one place",
            "No automatic charges — renew only when you choose",
          ].map((x) => (
            <li key={x} className="flex items-center gap-2.5 text-paper-soft">
              <span aria-hidden className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-accent-border/25 text-accent-border">
                <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden><path d="M2 6.5 4.8 9 10 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>{x}
            </li>
          ))}
        </ul>
      </aside>
      <div className="rise mx-auto w-full max-w-md lg:max-w-none">
        <h1 className="display-md">Welcome back</h1>
        <p className="mt-1 text-note leading-relaxed text-ink-soft [@media(max-height:640px)]:hidden">
          Log in to your dashboard — domain, website builder and your services.
        </p>
        {(bannerError || sp.reset) && (
          <div className="mt-3 space-y-2">
            {bannerError && <Banner tone="err">{bannerError}</Banner>}
            {sp.reset && <Banner tone="ok">Password changed — log in with the new one.</Banner>}
          </div>
        )}
        <div className="mt-4">
          <EasyLogin google={googleConfigured()} next={safeNext(sp.next)} />
          <p className="my-3 flex items-center gap-3 text-xs text-ink-faint"><span className="h-px flex-1 bg-line" />or log in with email<span className="h-px flex-1 bg-line" /></p>
        </div>
        <section className="pub-card">
          <form action={loginAction} className="space-y-3.5 p-5">
            <input type="hidden" name="next" value={safeNext(sp.next)} />
            <div>
              <label htmlFor="login-email" className="block text-note font-semibold">Email</label>
              <input id="login-email" name="email" type="email" required defaultValue={sp.email && /^[^\s@]+@[^\s@]+$/.test(sp.email) ? sp.email.slice(0, 120) : undefined} autoComplete="username" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                aria-invalid={credentialError ? true : undefined}
                aria-describedby={credentialError ? "login-password-error" : undefined}
                className={`${pillCls} mt-1.5 ${credentialError ? "border-danger" : ""}`} placeholder="you@example.com" />
            </div>
            <PasswordField id="login-password" name="password" label="Password"
              autoComplete="current-password" error={credentialError} compact />
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <label className="flex items-center gap-2.5 text-sm text-ink-soft">
                <input id="remember-me" type="checkbox" name="remember" defaultChecked className="h-4 w-4 accent-accent" />
                Keep me logged in
              </label>
              <Link href="/forgot" className="text-sm font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">Forgot your password?</Link>
            </div>
            <SubmitButton className="w-full rounded-full py-2.5" pendingLabel="Logging in…">Log in</SubmitButton>
          </form>
        </section>
        <p className="mt-3 text-sm text-ink-soft">
          No account yet? <Link href={safeNext(sp.next) ? `/signup?next=${encodeURIComponent(safeNext(sp.next))}` : "/signup"} className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">Get started</Link>
        </p>
      </div>
    </div>
  );
}

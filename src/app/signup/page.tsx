import Link from "next/link";
import { signupAction } from "@/lib/actions";
import { Notice } from "@/components/ui";
import { safeNext } from "@/lib/auth";
import { SubmitButton } from "@/components/client-bits";
import { PasswordField } from "../login/password-field";
export const metadata = { title: "Create account — AgentLuice", robots: { index: false, follow: false } };
const pillCls = "w-full rounded-xl border border-line-strong bg-surface px-5 py-3 text-base text-ink shadow-field transition placeholder:text-ink-faint";

export default async function Signup({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  // Place the server error on the field it belongs to; anything we cannot
  // attribute (rate limits) stays as a banner. The duplicate-account error
  // stays generic on purpose and attaches to email without confirming it.
  const nameError = sp.error && /enter your name/i.test(sp.error) ? sp.error : undefined;
  const passwordError = sp.error && /password of at least/i.test(sp.error) ? sp.error : undefined;
  const emailError = sp.error && /valid email|could not create/i.test(sp.error) ? sp.error : undefined;
  const phoneError = sp.error && /mobile number/i.test(sp.error) ? sp.error : undefined;
  const bannerError = sp.error && !nameError && !passwordError && !emailError && !phoneError ? sp.error : undefined;
  const next = safeNext(sp.next);
  // Arriving from a plan CTA: say plainly that the account comes first
  // and the chosen plan is waiting at checkout (docs/63 §2).
  const fromCheckout = next.startsWith("/checkout");
  const nextParams = (() => { try { return new URL(next, "https://x.invalid").searchParams; } catch { return new URLSearchParams(); } })();
  const chosenTemplate = (nextParams.get("template") ?? "").replace(/-/g, " ");
  const chosenPlan = (nextParams.get("plan") ?? "").replace(/-/g, " ");
  const toBuilder = next.startsWith("/dashboard/builder");
  const templateTitle = chosenTemplate.replace(/\b\w/g, (c) => c.toUpperCase());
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
        <p className="eyebrow">Get started</p>
      <h1 className="display-md mt-3">{fromCheckout ? "Create your account to continue" : toBuilder && templateTitle ? `Build with ${templateTitle}` : "Get started"}</h1>
      <p className="mt-2 text-body leading-relaxed text-ink-soft">
        {fromCheckout
          ? "Your chosen plan stays selected. Create your account and you go straight to checkout, where you review the price before paying — nothing is charged for creating an account."
          : toBuilder
            ? "Create your account and you go straight to the builder with your template selected. Add your business details, review the draft, then publish — nothing is charged for creating an account."
            : "Create an account, choose a plan, set up your website link or domain and build your website from a template."}
      </p>
      {(chosenPlan || chosenTemplate) && (
        <p className="mt-4 rounded-xl border border-line bg-accent-soft/60 px-4 py-3 text-sm font-medium text-ink" role="status">
          Your selection is saved{chosenPlan ? <>: <span className="capitalize">{chosenPlan}</span> plan</> : null}{chosenTemplate ? <> with the <span className="capitalize">{chosenTemplate}</span> template</> : null}. It will be waiting after you create your account.
        </p>
      )}
      {bannerError && <div className="mt-5"><Notice tone="err">{bannerError}</Notice></div>}
      <section className="pub-card mt-6">
        <form action={signupAction} className="space-y-4 p-6">
          <input type="hidden" name="next" value={next} />
          <div>
            <label htmlFor="signup-name" className="block text-note font-semibold">Your name</label>
            <input id="signup-name" name="name" required minLength={2} maxLength={80} autoComplete="name"
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? "signup-name-error" : undefined}
              className={`${pillCls} mt-1.5 ${nameError ? "border-danger" : ""}`} placeholder="Full name" />
            {nameError && <p id="signup-name-error" role="alert" className="mt-1.5 text-note font-medium text-danger">{nameError}</p>}
          </div>
          <div>
            <label htmlFor="signup-email" className="block text-note font-semibold">Email</label>
            <input id="signup-email" name="email" type="email" required autoComplete="username" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? "signup-email-error" : undefined}
              maxLength={160}
              className={`${pillCls} mt-1.5 ${emailError ? "border-danger" : ""}`} placeholder="you@example.com" />
            {emailError && <p id="signup-email-error" role="alert" className="mt-1.5 text-note font-medium text-danger">{emailError}</p>}
          </div>
          <div>
            <label htmlFor="signup-phone" className="block text-note font-semibold">Mobile number <span className="font-normal text-ink-soft">(optional)</span></label>
            <input id="signup-phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={16}
              aria-invalid={phoneError ? true : undefined}
              aria-describedby={phoneError ? "signup-phone-error" : "signup-phone-hint"}
              className={`${pillCls} mt-1.5 ${phoneError ? "border-danger" : ""}`} placeholder="10-digit mobile number" />
            {phoneError
              ? <p id="signup-phone-error" role="alert" className="mt-1.5 text-note font-medium text-danger">{phoneError}</p>
              : <p id="signup-phone-hint" className="mt-1.5 text-note text-ink-soft">So our team can reach you on WhatsApp about your account and orders. You can skip this and add it later.</p>}
          </div>
          <PasswordField id="signup-password" name="password" label="Password"
            autoComplete="new-password" minLength={8}
            hint="At least 8 characters." error={passwordError} />
          <SubmitButton className="w-full rounded-full py-3" pendingLabel="Creating account…">Create account</SubmitButton>
          <p className="text-xs leading-relaxed text-ink-soft">By creating an account you agree to our <Link href="/terms" className="tap-inline underline">terms</Link> and <Link href="/privacy" className="tap-inline underline">privacy policy</Link>.</p>
        </form>
      </section>
      <p className="mt-4 text-sm text-ink-soft">
        Already have an account? <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">Log in</Link>
      </p>
      </div>
    </div>
  );
}

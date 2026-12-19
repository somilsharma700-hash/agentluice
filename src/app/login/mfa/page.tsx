import { redirect } from "next/navigation";
import { pendingMfaUser } from "@/lib/auth";
import { mfaConfigured } from "@/lib/mfa";
import { claimPendingSecret } from "@/lib/mfa-pending";
import { verifyMfaLoginAction } from "@/lib/mfa-actions";
import { MfaEnrollPanel } from "@/components/mfa-bits";
import { Notice, inputCls, btnGhost } from "@/components/ui";
export const dynamic = "force-dynamic";
export const metadata = { title: "Two-factor sign-in — Agent Louis", robots: { index: false, follow: false } };

/* Second-factor screen. Reached only with an MFA-pending session (password
   already proven). Enrolled accounts enter a code; accounts past their
   enrollment grace window set MFA up here — sign-in is never a dead end. */
export default async function LoginMfa({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const pending = await pendingMfaUser();
  if (!pending) redirect("/login");
  const sp = await searchParams;
  const enrolled = !!pending!.mfaEnabledAt;
  // Pending secret is shown once only (claim stamps mfaPendingShownAt).
  const { secret: pendingSecret, hidden: pendingHidden } = enrolled
    ? { secret: null, hidden: false }
    : await claimPendingSecret(pending!.id);
  return (
    <div className="rise mx-auto w-full max-w-md py-10">
      <p className="eyebrow">Agent Louis · Sign-in</p>
      <h1 className="display-md mt-3">{enrolled ? "Enter your code" : "Set up two-factor authentication"}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
        {enrolled
          ? <>Signed in as {pending!.email}. Enter the 6-digit code from your authenticator app, or one of your recovery codes.</>
          : <>Your role ({pending!.role}) requires two-factor authentication. Set it up now to continue to the admin panel.</>}
      </p>
      <div className="mt-5 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.notice && <Notice>{sp.notice}</Notice>}
      </div>
      <section className="panel mt-6 p-6">
        {enrolled ? (
          <form action={verifyMfaLoginAction} className="space-y-4">
            <div>
              <label htmlFor="mfa-code" className="block text-[13px] font-semibold">
                Authenticator or recovery code
              </label>
              <input
                id="mfa-code" name="code" required autoComplete="one-time-code" autoFocus
                placeholder="123456"
                className={`${inputCls} mt-1.5 py-2.5 text-center font-mono text-lg tracking-[0.25em]`}
              />
            </div>
            <button className={`${btnGhost} w-full py-2.5`}>Verify and continue</button>
            <p className="text-xs leading-relaxed text-ink-soft">
              Lost your phone? A recovery code works once. If you have neither,
              ask the Owner to reset your two-factor setup from Admin → Settings.
            </p>
          </form>
        ) : (
          <MfaEnrollPanel
            email={pending!.email} pendingSecret={pendingSecret} pendingHidden={pendingHidden}
            configured={mfaConfigured()} needsStepUp={false}
          />
        )}
      </section>
    </div>
  );
}

import {
  confirmMfaEnrollmentAction, startMfaEnrollmentAction,
} from "@/lib/mfa-actions";
import { otpauthUri, STEP_UP_MINUTES } from "@/lib/mfa";
import { inputCls, btnGhost } from "@/components/ui";

/** Step-up re-authentication field for sensitive forms (refund, team
 *  disable/role change). Accepts the account password or a 6-digit
 *  authenticator code; a successful check covers STEP_UP_MINUTES. */
export function StepUpField({ id }: { id: string }) {
  // Collapsed by default: a confirm-password box on every card is a wall
  // (docs/92 NEVER #10). Tap "Confirm" to open it when acting.
  return (
    <details className="inline-block">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center text-[13px] font-medium whitespace-nowrap text-accent-deep" title="Confirm it is you: password or authenticator code">
        Confirm it's you
      </summary>
      <span className="mt-1.5 flex min-w-44 items-center gap-1.5 sm:max-w-56">
        <label htmlFor={id} className="sr-only">
          Confirm it is you: password or authenticator code
        </label>
        <input
          id={id} name="stepUp" type="password" autoComplete="current-password"
          placeholder="Password or 6-digit code"
          title={`Step-up confirmation for this sensitive action. Lasts ${STEP_UP_MINUTES} minutes.`}
          className={`${inputCls} min-w-0 px-3 py-1.5 text-[13px]`}
        />
      </span>
    </details>
  );
}

/** Enrollment panel shared by Admin → Settings and the restricted
 *  /login/mfa screen. `pendingSecret` is decrypted server-side for the
 *  account owner only and shown once so it can be added to an
 *  authenticator app (manual key + otpauth link; no QR dependency). */
export function MfaEnrollPanel({
  email, pendingSecret, configured, needsStepUp, pendingHidden = false,
}: {
  email: string;
  pendingSecret: string | null;
  configured: boolean;
  needsStepUp: boolean;
  /** Pending secret exists but was already shown once — restart to re-issue. */
  pendingHidden?: boolean;
}) {
  if (!configured) {
    return (
      <p className="mt-1.5 text-xs text-ink-soft">
        Two-factor is not available on this deployment yet — password sign-in stays on. Ask the Owner to enable it in hosting settings.
      </p>
    );
  }
  if (!pendingSecret) {
    return (
      <div className="mt-3 space-y-3">
        {pendingHidden && (
          <>
            <p className="text-xs text-ink-soft">
              Setup key already shown once — enter the 6-digit code, or restart for a fresh key.
            </p>
            <form action={confirmMfaEnrollmentAction} className="flex flex-wrap items-center gap-2">
              <label htmlFor="mfa-confirm-code" className="sr-only">6-digit code</label>
              <input
                id="mfa-confirm-code" name="code" inputMode="numeric" autoComplete="one-time-code"
                pattern="[0-9 ]{6,7}" required placeholder="123456"
                className={`${inputCls} w-32 py-1.5 text-center font-mono text-[15px] tracking-[0.2em]`}
              />
              <StepUpField id="mfa-confirm-stepup" />
              <button className={btnGhost}>Switch on two-factor</button>
            </form>
          </>
        )}
        <form action={startMfaEnrollmentAction} className="flex flex-wrap items-center gap-2">
          {needsStepUp && <StepUpField id="mfa-start-stepup" />}
          <button className={btnGhost}>{pendingHidden ? "Restart setup with a fresh key" : "Set up two-factor authentication"}</button>
          <p className="w-full text-xs text-ink-soft">
            Needs an authenticator app · about a minute · key shown once.
          </p>
        </form>
      </div>
    );
  }
  return (
    <div className="mt-3 space-y-3">
      <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-ink-soft">
        <li>
          In your authenticator app, add an account with this setup key:{" "}
          <span className="font-mono text-[13px] font-semibold break-all text-ink select-all">
            {pendingSecret.replace(/(.{4})/g, "$1 ").trim()}
          </span>
        </li>
        <li>
          Or open this link on the phone with your authenticator app:{" "}
          <a href={otpauthUri(email, pendingSecret)} className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">
            Add AgentLuice to authenticator
          </a>
        </li>
        <li>Enter the current 6-digit code to switch two-factor on.</li>
      </ol>
      <form action={confirmMfaEnrollmentAction} className="flex flex-wrap items-center gap-2">
        <label htmlFor="mfa-confirm-code" className="sr-only">6-digit code</label>
        <input
          id="mfa-confirm-code" name="code" inputMode="numeric" autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}" required placeholder="123456"
          className={`${inputCls} w-32 py-1.5 text-center font-mono text-[15px] tracking-[0.2em]`}
        />
        <StepUpField id="mfa-confirm-stepup" />
        <button className={btnGhost}>Switch on two-factor</button>
      </form>
      <p className="text-xs text-ink-soft">
        Key and recovery codes are shown once — save them somewhere safe.
      </p>
    </div>
  );
}

import {
  confirmMfaEnrollmentAction, startMfaEnrollmentAction,
} from "@/lib/mfa-actions";
import { otpauthUri, STEP_UP_MINUTES } from "@/lib/mfa";
import { inputCls, btnGhost } from "@/components/ui";

/** Step-up re-authentication field for sensitive forms (refund, team
 *  disable/role change). Accepts the account password or a 6-digit
 *  authenticator code; a successful check covers STEP_UP_MINUTES. */
export function StepUpField({ id }: { id: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <label htmlFor={id} className="sr-only">
        Confirm it is you: password or authenticator code
      </label>
      <input
        id={id} name="stepUp" type="password" autoComplete="current-password"
        placeholder="Password or 6-digit code"
        title={`Step-up confirmation for this sensitive action. Lasts ${STEP_UP_MINUTES} minutes.`}
        className={`${inputCls} w-44 py-1.5 text-[13px]`}
      />
    </span>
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
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">
        Two-factor setup is not available yet: the server encryption key
        (<span className="font-mono text-[13px]">MFA_ENCRYPTION_KEY</span>) has not been set
        in hosting settings. Set a 32-byte key there, then return here to enroll.
        Until then, sign-in continues with your password only.
      </p>
    );
  }
  if (!pendingSecret) {
    return (
      <div className="mt-3 space-y-3">
        {pendingHidden && (
          <>
            <p className="text-sm leading-relaxed text-ink-soft">
              Your setup key was already shown once, so it is not displayed
              again. If you added it to your authenticator app, enter the
              current 6-digit code below to switch two-factor on. If you
              missed the key, restart setup to get a fresh one.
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
          <p className="w-full text-xs leading-relaxed text-ink-soft">
            You will need an authenticator app (Google Authenticator, Microsoft
            Authenticator, 1Password, or similar). Setup takes about a minute.
            The setup key is shown once.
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
            Add Agent Louis to authenticator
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
      <p className="text-xs leading-relaxed text-ink-soft">
        This setup key is shown once — add it to your app now. Recovery
        codes are shown once after setup. Save them somewhere safe —
        they are the way back in if you lose your phone.
      </p>
    </div>
  );
}

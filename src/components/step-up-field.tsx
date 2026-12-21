import { STEP_UP_MINUTES } from "@/lib/step-up";
import { inputCls } from "@/components/ui";

/** Step-up password confirmation for sensitive forms (refund, team
 *  disable/role change). A successful check covers STEP_UP_MINUTES. */
export function StepUpField({ id }: { id: string }) {
  return (
    <details className="inline-block">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center text-[13px] font-medium whitespace-nowrap text-accent-deep" title="Confirm it is you: enter your password">
        Confirm it&apos;s you
      </summary>
      <span className="mt-1.5 flex min-w-44 items-center gap-1.5 sm:max-w-56">
        <label htmlFor={id} className="sr-only">Confirm it is you: enter your password</label>
        <input
          id={id} name="stepUp" type="password" autoComplete="current-password"
          placeholder="Your password"
          title={`Password confirmation for this sensitive action. Lasts ${STEP_UP_MINUTES} minutes.`}
          className={`${inputCls} min-w-0 px-3 py-1.5 text-[13px]`}
        />
      </span>
    </details>
  );
}

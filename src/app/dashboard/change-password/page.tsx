import { requireUser } from "@/lib/auth";
import { changePasswordAction } from "@/lib/actions";
import { Notice, Eyebrow } from "@/components/ui";
import { SubmitButton } from "@/components/client-bits";
import { PasswordField } from "@/app/login/password-field";
export const dynamic = "force-dynamic";
export const metadata = { title: "Change password — Louis Agent" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  // Attribute the server error to its field; rate-limit errors stay a banner.
  const currentError = sp.error && /current password is incorrect/i.test(sp.error) ? sp.error : undefined;
  const nextError = sp.error && /^new password/i.test(sp.error) ? sp.error : undefined;
  const bannerError = sp.error && !currentError && !nextError ? sp.error : undefined;
  return (
    <div className="rise mx-auto max-w-md py-6 sm:py-10">
      <Eyebrow>Account</Eyebrow>
      <h1 className="display-md mt-3">Change password</h1>
      {user.mustChangePassword && (
        <p className="mt-3 leading-relaxed text-ink-soft">Your password was set by our team. Please choose your own password now — only you will know it.</p>
      )}
      {bannerError && <div className="mt-5"><Notice tone="err">{bannerError}</Notice></div>}
      <section className="panel mt-6">
        <form action={changePasswordAction} className="space-y-4 p-6">
          <PasswordField id="change-current" name="current" label="Current password"
            autoComplete="current-password" error={currentError} />
          <PasswordField id="change-next" name="next" label="New password"
            autoComplete="new-password" minLength={8}
            hint="At least 8 characters, different from your current password."
            error={nextError} />
          <SubmitButton className="w-full rounded-full py-3" pendingLabel="Changing password…">Change password</SubmitButton>
        </form>
      </section>
    </div>
  );
}

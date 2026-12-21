import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { changePasswordAction } from "@/lib/actions";
import { Notice } from "@/components/ui";
import { SubmitButton } from "@/components/client-bits";
import { PasswordField } from "@/app/login/password-field";
export const dynamic = "force-dynamic";
export const metadata = { title: "Change password — AgentLuice" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  // Normal password change lives in Settings → Password tab. This page
  // only renders for a temporary password that must be changed first —
  // requireUser forces those users here and nowhere else, so redirecting
  // them to Settings would loop.
  if (!user.mustChangePassword) {
    const q = new URLSearchParams({ tab: "password" });
    if (sp.error) q.set("error", sp.error);
    if (sp.notice) q.set("notice", sp.notice);
    redirect(`/dashboard/settings?${q.toString()}`);
  }
  // Attribute the server error to its field; rate-limit errors stay a banner.
  const currentError = sp.error && /current password is incorrect/i.test(sp.error) ? sp.error : undefined;
  const nextError = sp.error && /^new password/i.test(sp.error) ? sp.error : undefined;
  const bannerError = sp.error && !currentError && !nextError ? sp.error : undefined;
  return (
    <div className="rise mx-auto max-w-md py-2">
      <h1 className="display-md">Change password</h1>
      <p className="mt-2 text-ink-soft">Choose your own password.</p>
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

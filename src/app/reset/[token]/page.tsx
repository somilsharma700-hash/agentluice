import { resetAction } from "@/lib/actions";
import { Notice, btnCls } from "@/components/ui";
import { PasswordField } from "@/app/login/password-field";
export const metadata = { title: "Reset password — Agent Louis", robots: { index: false, follow: false } };

export default async function Reset({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string>> }) {
  const { token } = await params;
  const sp = await searchParams;
  // Length errors belong to the field; anything else stays a banner.
  const fieldError = sp.error && /between 8 and 128/i.test(sp.error) ? sp.error : undefined;
  const bannerError = sp.error && !fieldError ? sp.error : undefined;
  return (
    <div className="mx-auto grid max-w-5xl gap-6 py-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-stretch">
      <aside className="band-ink relative hidden overflow-hidden rounded-2xl p-8 lg:flex lg:flex-col">
        <p className="font-display text-[22px] font-semibold tracking-tight">
          Agent<span className="text-mint"> Louis</span>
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
        <p className="mt-10 font-mono text-[11px] tracking-[0.18em] text-paper-faint uppercase">Agent Louis</p>
      </aside>
      <div className="rise mx-auto w-full max-w-md self-center lg:max-w-none">
        <p className="eyebrow">Password</p>
      <h1 className="display-md mt-3">Set a new password</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">Choose a password you have not used here before.</p>
      {bannerError && <div className="mt-5"><Notice tone="err">{bannerError}</Notice></div>}
      <section className="panel mt-6">
        <form action={resetAction} className="space-y-4 p-6">
          <input type="hidden" name="token" value={token} />
          <PasswordField id="reset-password" name="password" label="New password"
            autoComplete="new-password" minLength={8}
            hint="At least 8 characters." error={fieldError} />
          <button className={`${btnCls} w-full py-3`}>Change password</button>
        </form>
      </section>
      </div>
    </div>
  );
}

import { resetAction } from "@/lib/actions";
import { Notice, btnCls } from "@/components/ui";
import { PasswordField } from "@/app/login/password-field";
export const metadata = { title: "Reset password — AgentLuice", robots: { index: false, follow: false } };

export default async function Reset({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string>> }) {
  const { token } = await params;
  const sp = await searchParams;
  // Length errors belong to the field; anything else stays a banner.
  const fieldError = sp.error && /between 8 and 128/i.test(sp.error) ? sp.error : undefined;
  const bannerError = sp.error && !fieldError ? sp.error : undefined;
  return (
    <div className="mx-auto grid max-w-4xl gap-5 py-5 lg:py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-stretch">
      <aside className="band-ink relative hidden overflow-hidden rounded-2xl p-6 lg:flex lg:flex-col">
        <p className="font-display text-2xl font-semibold tracking-tight">
          Agent<span className="text-accent-border">Luice</span>
        </p>
        <div className="mt-auto">
          <p className="display-md max-w-sm text-paper-band">
            Your website, WhatsApp, social media and ads — managed from one dashboard.
          </p>
          <ul className="mt-4 space-y-2 border-t border-white/15 pt-4 text-sm">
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
        <p className="mt-6 font-mono text-micro tracking-[0.18em] text-paper-faint uppercase">AgentLuice</p>
      </aside>
      <div className="rise mx-auto w-full max-w-md self-center lg:max-w-none">
        <p className="eyebrow">Password</p>
      <h1 className="display-md mt-2">Set a new password</h1>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">Choose a password you have not used here before.</p>
      {bannerError && <div className="mt-5"><Notice tone="err">{bannerError}</Notice></div>}
      <section className="panel mt-4">
        <form action={resetAction} className="space-y-3.5 p-5">
          <input type="hidden" name="token" value={token} />
          <PasswordField id="reset-password" name="password" label="New password"
            autoComplete="new-password" minLength={8}
            hint="At least 8 characters." error={fieldError} />
          <button className={`${btnCls} w-full py-2.5`}>Change password</button>
        </form>
      </section>
      </div>
    </div>
  );
}

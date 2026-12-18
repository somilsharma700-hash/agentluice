import { resetAction } from "@/lib/actions";
import { Notice, inputCls, btnCls, Card } from "@/components/ui";

export default async function Reset({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string>> }) {
  const { token } = await params;
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md py-14">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Louis Agent · Phase 1</p>
      <h1 className="mt-3 font-display text-3xl font-medium tracking-tight">Set a new password</h1>
      <p className="mt-2 text-ink-soft">Choose a password you have not used here before.</p>
      {sp.error && <div className="mt-5"><Notice tone="err">{sp.error}</Notice></div>}
      <Card className="mt-5">
        <form action={resetAction} className="space-y-4 p-6">
          <input type="hidden" name="token" value={token} />
          <div>
            <label htmlFor="reset-password" className="block text-sm font-semibold">New password</label>
            <input id="reset-password" name="password" type="password" required minLength={8} autoComplete="new-password" aria-describedby="reset-password-hint" className={`${inputCls} mt-1.5`} />
            <p id="reset-password-hint" className="mt-1.5 text-xs text-ink-soft">At least 8 characters.</p>
          </div>
          <button className={`${btnCls} w-full py-3`}>Change password</button>
        </form>
      </Card>
    </div>
  );
}

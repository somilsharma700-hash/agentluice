import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AddPasskey, RevokePasskey, UnlinkGoogle } from "@/components/easy-login";
import { googleConfigured } from "@/lib/easy-auth";
import Link from "next/link";
import { updateProfileAction } from "@/lib/pdf-actions";
import { deleteMyAccountAction } from "@/lib/account-actions";
import { Notice, inputCls } from "@/components/ui";
import { SubmitButton } from "@/components/client-bits";
export default async function Security({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const passkeys = await db.passkey.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  const me = await db.user.findUnique({ where: { id: user.id }, select: { googleSub: true, name: true, phone: true, email: true } });
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="display-md">Your profile &amp; login</h1>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-4"><Notice tone="ok">{sp.notice}</Notice></div>}
      <section className="panel mt-6 p-6">
        <h2 className="text-[15px] font-semibold tracking-tight">Profile</h2>
        <form action={updateProfileAction} className="mt-4 grid gap-3">
          <label className="grid gap-1 text-sm font-medium">Your name
            <input name="name" defaultValue={me?.name ?? ""} required maxLength={80} className={inputCls} autoComplete="name" />
          </label>
          <label className="grid gap-1 text-sm font-medium">Phone (for service updates)
            {/* A masked stored value (e.g. demo 98XXXXXX01) is not a real
                number — never prefill it into an editable field. */}
            <input name="phone" defaultValue={/x/i.test(me?.phone ?? "") ? "" : me?.phone ?? ""} inputMode="tel" className={inputCls} autoComplete="tel" placeholder="Add your phone number" />
            {/x/i.test(me?.phone ?? "") && <span className="text-xs font-normal text-ink-soft">No real phone number is saved yet — add yours for service updates.</span>}
          </label>
          <p className="text-sm text-ink-soft">Login email: <span className="font-semibold text-ink">{me?.email}</span> — this stays your login ID.</p>
          <SubmitButton className="w-fit rounded-full px-5 py-2.5" pendingLabel="Saving…">Save profile</SubmitButton>
        </form>
        <p className="mt-5 border-t border-line pt-4 text-sm">
          <Link href="/dashboard/change-password" className="font-semibold text-accent-deep underline">Change your password</Link>
        </p>
      </section>
      <p className="mt-2 text-[15px] text-ink-soft">Face ID / passkey on this device — no password typing here.</p>
      <section className="panel mt-6 space-y-4 p-6">
        <AddPasskey />
        {passkeys.length > 0 && <ul className="space-y-2 text-sm text-ink-soft">
          {passkeys.map((k) => <li key={k.id} className="flex justify-between border-t border-line pt-2">
            <span>{k.label}</span><span>{k.lastUsedAt ? `Last used ${k.lastUsedAt.toISOString().slice(0,10)}` : "Not used yet"} <RevokePasskey id={k.id} /></span></li>)}
        </ul>}
        <p className="text-sm text-ink-soft">Google login: {me?.googleSub ? <>connected to this account. <UnlinkGoogle /></> : googleConfigured() ? "log in with Google using this email to connect it." : "not connected yet."}</p>
      </section>
      <section className="panel mt-6 space-y-4 p-6">
        <h2 className="text-[15px] font-semibold tracking-tight">Your data</h2>
        <p className="text-sm text-ink-soft">Download everything we hold about your account — profile, orders, invoices, plans, websites, domains and support messages — as one file.</p>
        <a href="/api/account/export" className="inline-flex rounded-full border border-line-strong px-5 py-2.5 text-sm font-semibold">Download my data</a>
        <details className="border-t border-line pt-4">
          <summary className="cursor-pointer text-sm font-semibold text-red-700">Delete my account</summary>
          <p className="mt-2 text-sm text-ink-soft">This erases your name, email, phone and login, unpublishes your websites and cancels active plans. Order and invoice records are kept without your personal details, as tax law requires. This cannot be undone — download your data first if you want a copy.</p>
          <form action={deleteMyAccountAction} className="mt-3 grid max-w-sm gap-3">
            <label className="grid gap-1 text-sm font-medium">Your password
              <input name="password" type="password" required autoComplete="current-password" className={inputCls} />
            </label>
            <label className="grid gap-1 text-sm font-medium">Type DELETE to confirm
              <input name="confirm" required autoComplete="off" className={inputCls} placeholder="DELETE" />
            </label>
            <button className="w-fit rounded-full bg-red-700 px-5 py-2.5 text-sm font-semibold text-white">Delete my account</button>
          </form>
        </details>
      </section>
    </div>
  );
}

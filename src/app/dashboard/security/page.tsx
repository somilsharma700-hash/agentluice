import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AddPasskey, RevokePasskey, UnlinkGoogle } from "@/components/easy-login";
import { googleConfigured } from "@/lib/easy-auth";
export default async function Security() {
  const user = await requireUser();
  const passkeys = await db.passkey.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  const me = await db.user.findUnique({ where: { id: user.id }, select: { googleSub: true } });
  return (
    <div className="mx-auto max-w-2xl py-8">
      <p className="eyebrow">Security</p>
      <h1 className="display-md mt-3">Easy, safe login</h1>
      <p className="mt-2 text-[15px] text-ink-soft">Add Face ID / passkey on this device and you will not need to type your password here again. Your password still works everywhere else.</p>
      <section className="panel mt-6 space-y-4 p-6">
        <AddPasskey />
        {passkeys.length > 0 && <ul className="space-y-2 text-sm text-ink-soft">
          {passkeys.map((k) => <li key={k.id} className="flex justify-between border-t border-line pt-2">
            <span>{k.label}</span><span>{k.lastUsedAt ? `Last used ${k.lastUsedAt.toISOString().slice(0,10)}` : "Not used yet"} <RevokePasskey id={k.id} /></span></li>)}
        </ul>}
        <p className="text-sm text-ink-soft">Google login: {me?.googleSub ? <>connected to this account. <UnlinkGoogle /></> : googleConfigured() ? "log in with Google using this email to connect it." : "not connected yet."}</p>
      </section>
    </div>
  );
}

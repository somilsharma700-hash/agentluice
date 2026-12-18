import Link from "next/link";
import { signupAction } from "@/lib/actions";
import { Notice, inputCls, labelCls } from "@/components/ui";
export default async function Signup({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md py-10">
      <h1 className="font-display text-4xl font-black">Account banao</h1>
      <p className="mt-2 text-ink-soft">Ek minute lagega. Plan baad me chun sakte ho.</p>
      {sp.error === "exists" && <div className="mt-4"><Notice tone="err">Is email ka account pehle se hai — login karo.</Notice></div>}
      {sp.error === "details" && <div className="mt-4"><Notice tone="err">Jaankari adhoori hai — password kam se kam 8 akshar ka rakho.</Notice></div>}
      <form action={signupAction} className="receipt mt-6 space-y-4 rounded-xl p-6">
        <div><label className={labelCls}>Tumhara naam</label><input name="name" required className={inputCls} /></div>
        <div><label className={labelCls}>Dukaan ka naam</label><input name="businessName" className={inputCls} /></div>
        <div><label className={labelCls}>Email</label><input name="email" type="email" required className={inputCls} /></div>
        <div><label className={labelCls}>Phone / WhatsApp</label><input name="phone" required className={inputCls} /></div>
        <div><label className={labelCls}>Password (8+ akshar)</label><input name="password" type="password" required minLength={8} className={inputCls} /></div>
        <button className="w-full rounded-full bg-brick px-6 py-3 font-bold text-white">Account banao</button>
      </form>
      <p className="mt-4 text-sm">Account hai? <Link href="/login" className="font-bold text-teal-deep underline">Login karo</Link></p>
    </div>
  );
}

import Link from "next/link";
import { signupAction } from "@/lib/actions";
import { Notice, inputCls, btnCls } from "@/components/ui";

export default async function Signup({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="font-display text-3xl font-black">Apna idea shuru karo</h1>
      <p className="mt-2 text-ink-soft">Ek minute lagega. Koi payment nahi hai Phase 1 me.</p>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
      <form action={signupAction} className="receipt mt-5 space-y-4 rounded-xl p-5">
        <label className="block text-sm font-bold">Naam<input name="name" required className={`${inputCls} mt-1`} placeholder="Tumhara naam" /></label>
        <label className="block text-sm font-bold">Email<input name="email" type="email" required className={`${inputCls} mt-1`} /></label>
        <label className="block text-sm font-bold">Password (kam se kam 8 akshar)<input name="password" type="password" required minLength={8} className={`${inputCls} mt-1`} /></label>
        <button className={`${btnCls} w-full`}>Account banao</button>
      </form>
      <p className="mt-4 text-sm text-ink-soft">Pehle se account hai? <Link href="/login" className="font-bold text-teal-deep">Login</Link></p>
    </div>
  );
}

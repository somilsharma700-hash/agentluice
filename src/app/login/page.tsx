import Link from "next/link";
import { loginAction } from "@/lib/actions";
import { Notice, inputCls, btnCls } from "@/components/ui";

export default async function Login({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="font-display text-3xl font-black">Login</h1>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.reset && <Notice>Password badal gaya. Ab naye password se login karo.</Notice>}
      </div>
      <form action={loginAction} className="receipt mt-5 space-y-4 rounded-xl p-5">
        <label className="block text-sm font-bold">Email<input name="email" type="email" required className={`${inputCls} mt-1`} placeholder="tumhara@email.com" /></label>
        <label className="block text-sm font-bold">Password<input name="password" type="password" required className={`${inputCls} mt-1`} /></label>
        <button className={`${btnCls} w-full`}>Login karo</button>
        <p className="text-sm text-ink-soft"><Link href="/forgot" className="font-bold text-teal-deep">Password bhool gaye?</Link></p>
      </form>
      <p className="mt-4 text-sm text-ink-soft">Account nahi hai? <Link href="/signup" className="font-bold text-teal-deep">Shuru karo</Link></p>
      <div className="receipt mt-6 rounded-xl p-4 text-sm">
        <p className="font-black">Demo login (test ke liye)</p>
        <p className="mt-1 text-ink-soft">User: demo@louisagent.in / Demo@12345<br />Admin: admin@louisagent.in / Admin@12345</p>
      </div>
    </div>
  );
}

import Link from "next/link";
import { loginAction } from "@/lib/actions";
import { Notice, inputCls, labelCls } from "@/components/ui";
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md py-10">
      <h1 className="font-display text-4xl font-black">Login</h1>
      {sp.error && <div className="mt-4"><Notice tone="err">Email ya password galat hai.</Notice></div>}
      <form action={loginAction} className="receipt mt-6 space-y-4 rounded-xl p-6">
        <div><label className={labelCls}>Email</label><input name="email" type="email" required className={inputCls} /></div>
        <div><label className={labelCls}>Password</label><input name="password" type="password" required className={inputCls} /></div>
        <button className="w-full rounded-full bg-ink px-6 py-3 font-bold text-paper">Khata kholo</button>
      </form>
      <p className="mt-4 text-sm">Naye ho? <Link href="/signup" className="font-bold text-teal-deep underline">Account banao</Link></p>
    </div>
  );
}

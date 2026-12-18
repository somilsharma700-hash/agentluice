import Link from "next/link";
import { forgotAction } from "@/lib/actions";
import { Notice, inputCls, btnCls } from "@/components/ui";

export default async function Forgot({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="font-display text-3xl font-black">Password bhool gaye?</h1>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.sent && <Notice>Agar ye email hai to reset link ban gaya hai. Email service abhi judi nahi hai — test version me link neeche dikhta hai.</Notice>}
        {sp.dev && <Notice>Test reset link: <Link className="underline" href={sp.dev}>{sp.dev}</Link></Notice>}
      </div>
      <form action={forgotAction} className="receipt mt-5 space-y-4 rounded-xl p-5">
        <label className="block text-sm font-bold">Email<input name="email" type="email" required className={`${inputCls} mt-1`} /></label>
        <button className={`${btnCls} w-full`}>Reset link banao</button>
      </form>
    </div>
  );
}

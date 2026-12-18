import { resetAction } from "@/lib/actions";
import { Notice, inputCls, btnCls } from "@/components/ui";

export default async function Reset({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<Record<string, string>> }) {
  const { token } = await params;
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="font-display text-3xl font-black">Naya password</h1>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
      <form action={resetAction} className="receipt mt-5 space-y-4 rounded-xl p-5">
        <input type="hidden" name="token" value={token} />
        <label className="block text-sm font-bold">Naya password (8+ akshar)<input name="password" type="password" required minLength={8} className={`${inputCls} mt-1`} /></label>
        <button className={`${btnCls} w-full`}>Password badlo</button>
      </form>
    </div>
  );
}

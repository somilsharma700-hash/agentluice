import { requireUser } from "@/lib/auth";
import { settingsAction } from "@/lib/actions";
import { Notice, inputCls, labelCls } from "@/components/ui";
export default async function Settings({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  return (
    <div className="mt-6 max-w-xl">
      <h1 className="font-display text-3xl font-black">Settings</h1>
      {sp.saved && <div className="mt-4"><Notice>Save ho gaya.</Notice></div>}
      <form action={settingsAction} className="receipt mt-6 space-y-4 rounded-xl p-6">
        <div><label className={labelCls}>Naam</label><input name="name" defaultValue={user.name} className={inputCls} /></div>
        <div><label className={labelCls}>Dukaan ka naam</label><input name="businessName" defaultValue={user.businessName ?? ""} className={inputCls} /></div>
        <div><label className={labelCls}>Phone / WhatsApp</label><input name="phone" defaultValue={user.phone ?? ""} className={inputCls} /></div>
        <div><label className={labelCls}>Email (badla nahi ja sakta)</label><input value={user.email} disabled className={inputCls} /></div>
        <button className="rounded-full bg-ink px-6 py-3 font-bold text-paper">Save karo</button>
      </form>
    </div>
  );
}

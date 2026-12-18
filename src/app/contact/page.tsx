import { inquiryAction } from "@/lib/actions";
import { Notice, inputCls, labelCls } from "@/components/ui";
export default async function Contact({ searchParams }: { searchParams: Promise<{ done?: string; error?: string; interest?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-xl py-10">
      <h1 className="font-display text-4xl font-black">Baat karo</h1>
      <p className="mt-2 text-ink-soft">Sawaal likho, team jawab degi. Koi zabardasti wala sales call nahi.</p>
      {sp.done && <div className="mt-4"><Notice>Mil gaya. Team jald jawab degi.</Notice></div>}
      {sp.error && <div className="mt-4"><Notice tone="err">Kuch adhoora hai — naam, sahi phone aur message zaroor likho.</Notice></div>}
      <form action={inquiryAction} className="receipt mt-6 space-y-4 rounded-xl p-6">
        <input type="text" name="website" className="hidden" tabIndex={-1} autoComplete="off" />
        <div><label className={labelCls}>Tumhara naam</label><input name="name" required className={inputCls} /></div>
        <div><label className={labelCls}>Phone / WhatsApp number</label><input name="phone" required className={inputCls} /></div>
        <div><label className={labelCls}>Email (chaaho to)</label><input name="email" type="email" className={inputCls} /></div>
        <div><label className={labelCls}>Dukaan ka naam</label><input name="business" className={inputCls} /></div>
        <div><label className={labelCls}>Kisme interest hai?</label>
          <select name="interest" className={inputCls} defaultValue={sp.interest ?? "general"}>
            <option value="general">Bas jaanna hai</option>
            <option value="bundle">Bundle</option>
            <option value="website">Website</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="social">Social Media</option>
            <option value="ads">Ads</option>
            <option value="geo">GEO / AI (aane wala hai)</option>
          </select></div>
        <div><label className={labelCls}>Message</label><textarea name="message" required rows={4} className={inputCls} /></div>
        <button className="w-full rounded-full bg-brick px-6 py-3 font-bold text-white">Bhejo</button>
      </form>
    </div>
  );
}

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Notice, TestModeBadge, inputCls, labelCls } from "@/components/ui";
import { buyDomainAction, connectDomainAction, verifyDomainAction } from "@/lib/actions";
export const dynamic = "force-dynamic";
export default async function Domains({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const domains = await db.domain.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return (
    <div className="mt-6">
      <h1 className="font-display text-3xl font-black">Website ka naam (domain)</h1>
      <p className="mt-2 text-ink-soft">Teen raaste hain — free subdomain, naya domain khareedna, ya apna purana domain jodna. Domain hamesha aapke naam par rahega.</p>
      {sp.requested && <div className="mt-4"><Notice>Domain ki request mil gayi. Team aapke naam par register karke batayegi.</Notice></div>}
      {sp.connected && <div className="mt-4"><Notice>Domain note kar liya. Neeche di gayi TXT line apne domain me lagao, phir "Checking karo" dabao.</Notice></div>}
      {sp.verify === "ok" && <div className="mt-4"><Notice>Badhaai ho — domain verify ho gaya, sach me aapka hai.</Notice></div>}
      {sp.verify === "fail" && <div className="mt-4"><Notice tone="err">Abhi TXT line nahi mili. Line lagane ke baad kuch der ruk kar dobara checking karo.</Notice></div>}
      {sp.error && <div className="mt-4"><Notice tone="err">Domain ka naam sahi likho, jaise meridukaan.com — ya ye naam pehle se liya hua hai.</Notice></div>}

      <div className="mt-6 grid gap-5 md:grid-cols-3">
        <section className="receipt rounded-xl p-5">
          <h2 className="font-display text-xl font-black">1. Free subdomain</h2>
          <p className="mt-2 text-sm text-ink-soft">Builder me website live karte waqt naam chuno, jaise meridukaan.louisagent — bilkul free.</p>
          <a href="/dashboard/builder" className="mt-3 inline-block font-bold text-teal-deep underline">Builder kholo</a>
        </section>
        <section className="receipt rounded-xl p-5">
          <h2 className="font-display text-xl font-black">2. Naya domain khareedo</h2>
          <p className="mt-2"><TestModeBadge>Test mode — team haath se register karegi</TestModeBadge></p>
          <form action={buyDomainAction} className="mt-3 space-y-3">
            <div><label className={labelCls}>Chahiye wala naam</label>
              <input name="hostname" required className={inputCls} placeholder="meridukaan.com" /></div>
            <button className="rounded-full bg-ink px-5 py-2.5 font-bold text-paper">Request bhejo</button>
          </form>
        </section>
        <section className="receipt rounded-xl p-5">
          <h2 className="font-display text-xl font-black">3. Apna domain jodo</h2>
          <form action={connectDomainAction} className="mt-3 space-y-3">
            <div><label className={labelCls}>Tumhara domain</label>
              <input name="hostname" required className={inputCls} placeholder="meridukaan.in" /></div>
            <button className="rounded-full bg-ink px-5 py-2.5 font-bold text-paper">Jodna shuru karo</button>
          </form>
        </section>
      </div>

      <h2 className="mt-10 font-display text-2xl font-black">Mere naam</h2>
      {domains.length === 0 && <p className="mt-2 text-ink-soft">Abhi koi naam nahi joda.</p>}
      <div className="mt-3 space-y-3">
        {domains.map((d) => (
          <article key={d.id} className="receipt rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <b>{d.type === "SUBDOMAIN" ? `${d.hostname}.louisagent` : d.hostname}</b>
                <p className="text-sm text-ink-soft">{d.type} · {d.status}{d.note ? ` · ${d.note}` : ""}</p>
              </div>
              <span className={`stamp ${d.status === "ACTIVE" || d.status === "VERIFIED" ? "text-teal-deep" : d.status === "FAILED" ? "text-brick" : "text-marigold"}`}>{d.status}</span>
            </div>
            {d.type === "OWN" && d.verificationToken && d.status !== "VERIFIED" && (
              <div className="mt-4 rounded-lg bg-paper-deep p-4 text-sm">
                <p className="font-bold">Apne domain me ye TXT line lagao:</p>
                <p className="mt-1 break-all font-mono text-xs">Naam/Host: _louis-agent · Value: {d.verificationToken}</p>
                <div className="mt-3 grid gap-2 text-ink-soft md:grid-cols-3">
                  <p><b>Manual DNS:</b> domain panel me TXT record jodo, host _louis-agent rakho.</p>
                  <p><b>Namecheap:</b> Domain List → Advanced DNS → Add New Record → TXT.</p>
                  <p><b>Cloudflare:</b> DNS → Records → Add record → TXT, naam _louis-agent.</p>
                </div>
                <form action={verifyDomainAction} className="mt-3">
                  <input type="hidden" name="id" value={d.id} />
                  <button className="rounded-full bg-teal-deep px-5 py-2.5 font-bold text-white">Checking karo</button>
                </form>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

import Link from "next/link";
import { db } from "@/lib/db";
import { PlanCard, TemplatePreview } from "@/components/ui";
import { inr } from "@/lib/core";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [bundles, templates] = await Promise.all([
    db.plan.findMany({ where: { kind: "BUNDLE", active: true }, orderBy: { sortOrder: "asc" } }),
    db.template.findMany({ where: { active: true }, take: 3 }),
  ]);
  return (
    <div className="ledger">
      <section className="grid items-center gap-10 py-12 md:grid-cols-2">
        <div>
          <p className="stamp text-teal-deep">Dukaan-daar ke liye</p>
          <h1 className="mt-4 font-display text-4xl font-black leading-tight md:text-5xl">
            Dukaan ki website, WhatsApp, Social aur Ads —{" "}
            <span className="text-brick">ek hi khate me.</span>
          </h1>
          <p className="mt-4 text-lg text-ink-soft">
            Taiyaar jawab do, kareeb 9 minute me website banao. Keemat pehle
            se saaf, GST ke saath. Domain aur account hamesha aapke naam par —
            bandhan wala system nahi.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/pricing" className="rounded-full bg-brick px-6 py-3 font-bold text-white">
              Bundle dekho — {inr(199900)}/mahina se
            </Link>
            <Link href="/templates" className="rounded-full border border-ink px-6 py-3 font-bold">
              Design dekho
            </Link>
          </div>
          <ul className="mt-6 space-y-1 text-sm font-semibold">
            <li>✓ Mahina wala plan, jab chaaho band karo</li>
            <li>✓ Kaam ki progress dashboard me dikhti hai</li>
            <li>✓ Hindi me samjhaya jayega, technical jargon nahi</li>
          </ul>
        </div>
        <div className="receipt rounded-2xl p-5">
          <p className="text-sm font-bold text-ink-soft">Website builder — aise banti hai website</p>
          <ol className="mt-3 space-y-3 text-sm">
            <li className="border-b border-dashed border-line pb-2"><b>1. Design chuno</b> — salon, cafe, clinic ke taiyaar design</li>
            <li className="border-b border-dashed border-line pb-2"><b>2. Taiyaar jawab do</b> — dukaan ka naam, area, WhatsApp number, services</li>
            <li className="border-b border-dashed border-line pb-2"><b>3. Website taiyaar</b> — dekho, sudhaaro, phone par bhi check karo</li>
            <li><b>4. Live karo</b> — apna naam jodo, QR aur WhatsApp par share karo</li>
          </ol>
          {templates[0] && (
            <div className="mt-4">
              <TemplatePreview palette={templates[0].palette} layout={templates[0].layout}
                name={templates[0].name} headline={templates[0].headline} />
            </div>
          )}
        </div>
      </section>

      <section className="py-10">
        <h2 className="font-display text-3xl font-black">Bundle — poora pack, kam keemat</h2>
        <p className="mt-2 text-ink-soft">
          Alag-alag lene se sasta. Ek order, ek bill, saari service chalu.
          WhatsApp message kharcha aur ad ka paisa hamesha alag aur saaf likha.
        </p>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {bundles.map((p, i) => (
            <PlanCard key={p.id} plan={p} period="monthly" highlight={i === 1} />
          ))}
        </div>
        <p className="mt-4 text-sm">
          Sirf ek service chahiye?{" "}
          <Link href="/pricing" className="font-bold text-teal-deep underline">
            Alag plan bhi hain — ₹999/mahina se
          </Link>
        </p>
      </section>

      <section className="grid gap-5 py-10 md:grid-cols-4">
        {[
          ["Website", "Taiyaar jawab se website, free subdomain ke saath.", "/services/website"],
          ["WhatsApp", "Offer aur reminder, number aapke naam par.", "/services/whatsapp"],
          ["Social Media", "Mahine ke 8 post, pehle aapki manzoori.", "/services/social-media"],
          ["Ads", "Campaign hum sambhalenge, ad account aapka.", "/services/ads"],
        ].map(([title, text, href]) => (
          <Link key={href} href={href} className="receipt rounded-xl p-5 hover:ring-2 hover:ring-teal-deep">
            <h3 className="font-display text-xl font-black">{title}</h3>
            <p className="mt-2 text-sm text-ink-soft">{text}</p>
            <p className="mt-3 text-sm font-bold text-teal-deep">Aur jaano →</p>
          </Link>
        ))}
      </section>

      <section className="receipt mb-6 rounded-2xl p-6">
        <h2 className="font-display text-2xl font-black">Saaf baat, pehle din se</h2>
        <div className="mt-4 grid gap-4 text-sm md:grid-cols-3">
          <p><b>Keemat chhupi nahi.</b> Jo keemat page par hai, wahi checkout par — GST ke saath total.</p>
          <p><b>Bandhan nahi.</b> Domain, WhatsApp number aur ad account aapke naam par rahenge.</p>
          <p><b>Kaam dikhega.</b> Har service ki progress aapke khate me, andhere me nahi.</p>
        </div>
      </section>
    </div>
  );
}

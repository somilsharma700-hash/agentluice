import Link from "next/link";
import { db } from "@/lib/db";
import { PlanCard, Notice } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Pricing({
  searchParams,
}: { searchParams: Promise<{ period?: string; need?: string }> }) {
  const sp = await searchParams;
  const period = sp.period === "yearly" ? "yearly" : "monthly";
  const plans = await db.plan.findMany({
    where: { active: true }, orderBy: { sortOrder: "asc" },
  });
  const bundles = plans.filter((p) => p.kind === "BUNDLE");
  const singles = plans.filter((p) => p.kind === "SINGLE");
  return (
    <div className="py-10">
      <h1 className="font-display text-4xl font-black">Keemat — saaf, GST ke saath</h1>
      <p className="mt-2 max-w-2xl text-ink-soft">
        Jo keemat yahan dikh rahi hai, checkout par wahi total lagega.
        WhatsApp message kharcha aur ad ka paisa alag hai — har plan ke neeche
        saaf likha hai.
      </p>
      {sp.need === "website" && (
        <div className="mt-4"><Notice tone="err">
          Website builder ke liye pehle Website plan ya koi Bundle chalu karo.
        </Notice></div>
      )}
      <div className="mt-6 inline-flex rounded-full border border-line bg-white p-1">
        <Link href="/pricing?period=monthly"
          className={`rounded-full px-5 py-2 font-bold ${period === "monthly" ? "bg-ink text-paper" : ""}`}>
          Mahina wala
        </Link>
        <Link href="/pricing?period=yearly"
          className={`rounded-full px-5 py-2 font-bold ${period === "yearly" ? "bg-ink text-paper" : ""}`}>
          Saal wala (setup maaf)
        </Link>
      </div>

      <h2 className="mt-10 font-display text-3xl font-black">Bundle — sabse pehle ye dekho</h2>
      <p className="mt-1 text-ink-soft">
        Poora pack ek saath, alag-alag lene se sasta. Ek order me saari
        service chalu, ek bill.
      </p>
      <div className="mt-6 grid gap-5 md:grid-cols-3">
        {bundles.map((p, i) => (
          <PlanCard key={p.id} plan={p} period={period} highlight={i === 1} />
        ))}
      </div>

      <h2 className="mt-12 font-display text-3xl font-black">Alag-alag plan</h2>
      <p className="mt-1 text-ink-soft">Sirf ek service chahiye to ye lo, baad me bundle par aa sakte ho.</p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {singles.map((p) => <PlanCard key={p.id} plan={p} period={period} />)}
      </div>

      <div className="receipt mt-10 rounded-xl p-5 text-sm">
        <p className="font-bold">Dhyaan do</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft">
          <li>Mahina wale plan par pehli baar setup fee ₹1,999 lagegi; saal wale par maaf.</li>
          <li>Saal wala: Website 10 mahine ki keemat me, baaki plan aur bundle 11 mahine ki keemat me.</li>
          <li>WhatsApp message kharcha prepaid wallet se katega (marketing ~₹1.10, utility ~₹0.20 per message).</li>
          <li>Ads me ad ka paisa aap seedha Meta/Google ko denge, hum sirf campaign sambhalenge.</li>
          <li>Plan band karne par service period ke aakhir tak chalegi; website 15 din grace me aur rahegi.</li>
        </ul>
      </div>
    </div>
  );
}

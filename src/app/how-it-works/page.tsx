import Link from "next/link";
const STEPS = [
  ["1. Plan ya Bundle chuno", "Mahina wala ya saal wala. Keemat GST ke saath pehle se saaf."],
  ["2. Account banao aur payment karo", "Payment hote hi service chalu, bill khate me aa jayega."],
  ["3. Website ka naam tay karo", "Free subdomain lo, naya domain khareedne ki request karo, ya apna purana domain jodo."],
  ["4. Design chuno, taiyaar jawab do", "6 sawaal — dukaan ka naam, type, area, WhatsApp, services, bhasha. Kareeb 9 minute ka target."],
  ["5. Website dekho aur sudhaaro", "Phone aur computer dono par preview. Headline, jaankari, samay badlo."],
  ["6. Live karo", "Subdomain par website live, QR aur WhatsApp par share karo."],
  ["7. Baaki service ka kaam dekho", "WhatsApp, Social aur Ads ka kaam dashboard me progress ke saath dikhega."],
];
export default function HowItWorks() {
  return (
    <div className="py-10">
      <h1 className="font-display text-4xl font-black">Kaise kaam karta hai</h1>
      <ol className="mt-8 max-w-2xl space-y-4">
        {STEPS.map(([t, d]) => (
          <li key={t} className="receipt rounded-xl p-5">
            <p className="font-display text-xl font-black">{t}</p>
            <p className="mt-1 text-ink-soft">{d}</p>
          </li>
        ))}
      </ol>
      <Link href="/pricing" className="mt-8 inline-block rounded-full bg-brick px-6 py-3 font-bold text-white">Keemat dekho</Link>
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PlanCard } from "@/components/ui";
export const dynamic = "force-dynamic";
const CONTENT: Record<string, { title: string; intro: string; points: string[]; planSlug: string }> = {
  website: { title: "Website", planSlug: "website",
    intro: "Design chuno, 6 taiyaar jawab do, website taiyaar. Kareeb 9 minute ka target, asli timer screen par dikhega.",
    points: ["Free subdomain milega, apna .com bhi jod sakte ho", "WhatsApp booking button har page par", "Phone par bhi sahi dikhegi", "Mahine me 2 baar hum sudhaar karke denge"] },
  whatsapp: { title: "WhatsApp", planSlug: "whatsapp",
    intro: "Offer, reminder aur dhanyavaad ke message WhatsApp par — number aur account aapke naam par.",
    points: ["Message templates hum banakar approval karwayenge", "Message kharcha prepaid wallet se, har message ka hisaab dikhega", "Graahak ki manzoori (opt-in) ke bina message nahi", "Number aapka, hum sirf madad ke liye judenge"] },
  "social-media": { title: "Social Media", planSlug: "social-media",
    intro: "Mahine ke 8 post — design aur likhai humari, manzoori aapki. Calendar pehle dikhega.",
    points: ["8 post mahina, tay seema saaf likhi hai", "Har post jaane se pehle aapki manzoori", "Profile ka bio, photo, highlights sudhaar", "Reel shoot chahiye to alag se baat hogi"] },
  ads: { title: "Ads", planSlug: "ads",
    intro: "Meta ya Google par 1 campaign hum sambhalenge. Ad account aapke naam par, ad ka paisa seedha aap denge.",
    points: ["Campaign banana, design aur likhai shaamil", "Budget aapke haath me, hum kharcha nahi chhupayenge", "Mahine ki report aasan bhasha me", "Result ki guarantee koi imaandaar aadmi nahi dega — hum bhi nahi"] },
};
export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = CONTENT[slug];
  if (!c) notFound();
  const [plan, bundles] = await Promise.all([
    db.plan.findUnique({ where: { slug: c!.planSlug } }),
    db.plan.findMany({ where: { kind: "BUNDLE", active: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <div className="py-10">
      <h1 className="font-display text-4xl font-black">{c!.title}</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">{c!.intro}</p>
      <ul className="mt-6 max-w-2xl space-y-2">
        {c!.points.map((p) => <li key={p} className="border-b border-dashed border-line pb-2">✓ {p}</li>)}
      </ul>
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {plan && <PlanCard plan={plan} period="monthly" />}
        {bundles.slice(0, 2).map((b, i) => <PlanCard key={b.id} plan={b} period="monthly" highlight={i === 1} />)}
      </div>
      <p className="mt-6 text-sm">Sawaal hai? <Link href="/contact" className="font-bold text-teal-deep underline">Baat karo</Link></p>
    </div>
  );
}

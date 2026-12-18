
import Link from "next/link";
import { Card, buttonVariants } from "@/components/ui";
export default function Page(){
  const steps=[
    ["1. Choose a plan","Website, WhatsApp, Social Media, Ads or GEO / AI — monthly or yearly. You can start with one service and upgrade the rest later."],
    ["2. Confirm your order","Our team confirms your order and sets up your service. Your invoice appears in your dashboard."],
    ["3. Set up your domain","In your dashboard: use a Louis Agent address, ask us to register a domain in your name, or connect a domain you already own — DNS record values and copy buttons are provided."],
    ["4. Build your website","Pick a template first. Add your business details, use the suggestion cards made for that template, then review and refine the draft before publishing."],
    ["5. Go live","Publish when the draft is ready — the draft is yours to refine first, and going live is a separate step you control. The service you bought shows as Active in your dashboard; delivery status and deliverables appear on its service page. Services you have not bought stay visible with an Upgrade button."],
  ];
  return (<div className="py-12"><p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">How it works</p>
    <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">From plan to live website.</h1>
    <div className="mt-8 space-y-4">{steps.map(([t,b])=>(<Card key={t} className="p-6"><h2 className="font-display text-xl font-semibold">{t}</h2><p className="mt-2 max-w-2xl leading-relaxed text-ink-soft">{b}</p></Card>))}</div>
    <Link href="/plans" className={`${buttonVariants({size:"lg"})} mt-8`}>See plans</Link></div>);
}

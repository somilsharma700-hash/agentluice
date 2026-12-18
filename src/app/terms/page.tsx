import { Card } from "@/components/ui";
export default function Page(){
  const rows=[
    ["Plans","Website, WhatsApp, Social Media and Ads plans are offered monthly and yearly. Prices shown are starting prices; taxes, ad spend and message charges, where they apply, are shown separately before any real payment."],
    ["Templates","Basic templates are included with the Website plan. Paid templates are previewed before purchase and licensed for one business website."],
    ["Your content","You are responsible for the business details, services and prices you publish. We do not invent reviews or results for your website."],
    ["Test mode","In this Phase 1 preview, checkout, domain purchase and AI generation are simulated. No real payment is taken and no real domain is registered."],
    ["Draft notice","This is a plain-language draft for the preview, not final legal terms. Final terms will be published before real payments."],
  ];
  return (<div className="mx-auto max-w-3xl py-12"><p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Terms</p>
    <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">Terms, in plain words</h1>
    <div className="mt-8 space-y-4">{rows.map(([t,b])=>(<Card key={t} className="p-6"><h2 className="font-semibold">{t}</h2><p className="mt-2 leading-relaxed text-ink-soft">{b}</p></Card>))}</div></div>);
}

import { Card } from "@/components/ui";
export default function Page(){
  const rows=[
    ["Plans","Website, WhatsApp, Social Media and Ads plans are offered monthly and yearly. Prices shown are starting prices; taxes, ad spend and message charges, where they apply, are shown separately before any real payment."],
    ["Templates","Included templates come with the Website plan. Premium templates are previewed before purchase and licensed for one business website."],
    ["Your content","You are responsible for the business details, services and prices you publish. We do not invent reviews or results for your website."],
    ["Payments","Payment gateway connection is pending. Until it is connected, checkout completes as a test payment and no money is charged. When online payment opens, the total — including any taxes — will be shown before you pay."],
    ["Renewal and cancellation","Plans stay active until the end of the paid period. Nothing renews or charges automatically. Cancel any time from your dashboard; cancellation takes effect at the end of the paid period."],
    ["Refunds","If we cannot deliver a service you paid for, we refund it in full."],
    ["Changes","We will notify you before any change to these terms takes effect."],
  ];
  return (<div className="mx-auto max-w-3xl py-12"><p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Terms</p>
    <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">Terms, in plain words</h1>
    <div className="mt-8 space-y-4">{rows.map(([t,b])=>(<Card key={t} className="p-6"><h2 className="font-semibold">{t}</h2><p className="mt-2 leading-relaxed text-ink-soft">{b}</p></Card>))}</div></div>);
}

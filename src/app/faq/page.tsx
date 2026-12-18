
import { Card } from "@/components/ui";
export default function Page(){
  const faqs=[
    ["How long does the website take?","Choose a template, add your business details, review and refine the draft, then publish. Connecting your own domain can take longer because DNS changes need time to spread — your site can stay live on a Louis Agent address meanwhile."],
    ["What is included in the Website plan?","The builder, included templates, publishing, hosting while the plan is active, and help connecting your domain. Premium templates are bought separately, after building with your own details."],
    ["Who owns my domain?","You do. Domains we register for you are set up in your name, and you can take your domain with you."],
    ["Are prices final?","Prices shown are starting prices. Anything extra — taxes, ad spend, message charges — is shown separately before payment."],
    ["How do renewal and cancellation work?","Your plan stays active until the end of the paid period. Renew from your dashboard at the price shown there; nothing is charged automatically. Cancel any time from your dashboard and the plan ends when the paid period ends."],
    ["What is your refund rule?","If we cannot deliver a service you paid for, we refund it in full. Contact support to ask."],
    ["Can I start with one service?","Yes. Buy one plan, see it marked Active in your dashboard, and upgrade WhatsApp, Social Media, Ads or GEO / AI whenever you are ready."],
  ];
  return (<div className="py-12"><p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">FAQ</p>
    <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">Common questions</h1>
    <div className="mt-8 space-y-4">{faqs.map(([q,a])=>(<Card key={q} className="p-6"><h2 className="font-semibold">{q}</h2><p className="mt-2 max-w-2xl leading-relaxed text-ink-soft">{a}</p></Card>))}</div></div>);
}

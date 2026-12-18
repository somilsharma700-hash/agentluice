
import { Card } from "@/components/ui";
export default function Page(){
  const faqs=[
    ["How long does the website take?","Our target is about 9 minutes from choosing a template to a finished draft website. Connecting your own domain can take longer because DNS changes need time to spread — your site can stay live on a subdomain meanwhile."],
    ["What is included in the Website plan?","The builder, basic templates, publishing on a subdomain, and help connecting your domain. Premium templates are bought separately, after previewing them with your own details."],
    ["Who owns my domain?","You do. Domains are set up in your name, and you can take your domain with you."],
    ["Are prices final?","Prices on this preview are starting prices. Anything extra — taxes, ad spend, message charges — is shown separately before any real payment."],
    ["What does test mode mean?","In this Phase 1 preview, checkout, domain purchase and AI generation are simulated and labelled. No real payment is taken and no real domain is registered yet."],
    ["Can I start with one service?","Yes. Buy one plan, see it marked Active in your dashboard, and upgrade WhatsApp, Social Media, Ads or GEO / AI whenever you are ready."],
  ];
  return (<div className="py-12"><p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">FAQ</p>
    <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">Common questions</h1>
    <div className="mt-8 space-y-4">{faqs.map(([q,a])=>(<Card key={q} className="p-6"><h2 className="font-semibold">{q}</h2><p className="mt-2 max-w-2xl leading-relaxed text-ink-soft">{a}</p></Card>))}</div></div>);
}

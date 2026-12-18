import { Card } from "@/components/ui";
export default function Page(){
  const rows=[
    ["Your account and services","Your dashboard, orders, invoices, domains and websites belong to your account. Another user cannot open them; ownership is checked on every request."],
    ["What our team can see","Inquiries and orders reach our team dashboard so we can deliver your service and raise invoices. Support messages are visible to our team."],
    ["Your domain","Domains are set up in your name. In this test preview no real domain is registered."],
    ["Test mode","Payments, domain purchase and AI generation are simulated and labelled in this Phase 1 preview. Preview data may be reset, so do not keep the only copy of anything important here."],
    ["Draft notice","This is a plain-language draft for the preview, not a final legal policy. A final privacy policy will be published before real payments and real customer data."],
  ];
  return (<div className="mx-auto max-w-3xl py-12"><p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Privacy</p>
    <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">Privacy, in plain words</h1>
    <div className="mt-8 space-y-4">{rows.map(([t,b])=>(<Card key={t} className="p-6"><h2 className="font-semibold">{t}</h2><p className="mt-2 leading-relaxed text-ink-soft">{b}</p></Card>))}</div></div>);
}

import { Card } from "@/components/ui";
export default function Page(){
  const rows=[
    ["Your account and services","Your dashboard, orders, invoices, domains and websites belong to your account. Another user cannot open them; ownership is checked on every request."],
    ["What our team can see","Inquiries and orders reach our team dashboard so we can deliver your service and raise invoices. Support messages are visible to our team."],
    ["Your domain","Domains we register for you are set up in your name."],
    ["Changes","We will notify you before any change to this policy takes effect."],
  ];
  return (<div className="mx-auto max-w-3xl py-12"><p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Privacy</p>
    <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">Privacy, in plain words</h1>
    <div className="mt-8 space-y-4">{rows.map(([t,b])=>(<Card key={t} className="p-6"><h2 className="font-semibold">{t}</h2><p className="mt-2 leading-relaxed text-ink-soft">{b}</p></Card>))}</div></div>);
}

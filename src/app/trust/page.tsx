import Link from "next/link";
import { Card, buttonVariants } from "@/components/ui";
export default function Page(){
  const rows=[
    ["Your domain stays yours","Domains are set up in your name. If you leave, your domain goes with you. We do not hold your domain hostage."],
    ["Refunds, plainly","In this test preview no real payment is taken. Before real payments begin, the refund rule will be published here in plain words — what is refundable, for how long, and how to ask."],
    ["Your data, exportable","You can download your orders and invoices from your dashboard at any time. Your website content is yours; ask support for a copy of your data and we will provide it."],
    ["Support model","Message us from your dashboard Support page or the contact form. Inquiries and orders reach our team dashboard; service status updates appear in your dashboard. We state response expectations honestly instead of promising 24×7 before we can staff it."],
    ["Email notifications","Transactional email (order, invoice and domain updates) is a placeholder in this preview — updates appear in your dashboard until an email provider is connected."],
    ["Backup and security basics","Accounts are password-protected, admin access is logged, and each client's data is checked by ownership on every request. Production backups and a stronger database are required before real customer data — the preview says so openly."],
    ["No lock-in tricks","Monthly plans stay monthly. Prices are shown before checkout. Ad spend and message charges stay separate and visible."],
  ];
  return (<div className="mx-auto max-w-3xl py-12">
    <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Trust & support</p>
    <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">Clear rules, before you pay.</h1>
    <div className="mt-8 space-y-4">{rows.map(([t,b])=>(<Card key={t} className="p-6"><h2 className="font-semibold">{t}</h2><p className="mt-2 leading-relaxed text-ink-soft">{b}</p></Card>))}</div>
    <Link href="/contact" className={`${buttonVariants({size:"md"})} mt-8`}>Talk to us</Link>
  </div>);
}


import Link from "next/link";
import { ArrowRight, Check, Globe, LayoutTemplate, Megaphone, MessageCircle, Share2 } from "lucide-react";
import { db } from "@/lib/db";
import { rupees } from "@/lib/catalog";
import { Badge, Card, buttonVariants } from "@/components/ui";
import { SitePreview, demoContent } from "@/components/site-preview";
export const dynamic = "force-dynamic";
const icons: Record<string, typeof Globe> = { website: Globe, whatsapp: MessageCircle, social: Share2, ads: Megaphone, geo: LayoutTemplate };
export default async function Home() {
  const [plans, templates] = await Promise.all([
    db.plan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.template.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, take: 3 }),
  ]);
  return (
    <div className="py-12">
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Louis Agent · For local businesses</p>
      <h1 className="mt-3 max-w-3xl font-display text-4xl leading-tight font-medium tracking-tight sm:text-5xl">Your website, WhatsApp, social media and ads — one dashboard.</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">Choose a monthly or yearly plan. Build your website from a template with AI help, connect your domain, and see every service you bought marked <strong className="text-ink">Active</strong> — the rest stay one click away as an upgrade.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/plans" className={buttonVariants({ size: "lg" })}>See plans <ArrowRight size={17} aria-hidden /></Link>
        <Link href="/templates" className={buttonVariants({ variant: "outline", size: "lg" })}>Browse templates</Link>
      </div>
      <p className="mt-3 text-sm text-ink-soft">Phase 1 preview: checkout, domain purchase and AI generation are in labelled test mode. No real payment is taken.</p>
      <h2 className="mt-14 font-display text-2xl font-semibold">How it works</h2>
      <ol className="mt-4 grid gap-4 md:grid-cols-5">
        {[["Choose a plan","Monthly or yearly — Website, WhatsApp, Social Media or Ads."],["We receive your order","Your inquiry and order reach our team dashboard."],["Set up your domain","Use a Louis Agent subdomain, buy a domain, or connect your own."],["Build your website","Pick a template, use ready-made prompt suggestions, review and refine."],["Go live","Purchased services show as Active. Others show an Upgrade button."]].map(([t,b],i)=>(
          <Card key={t} className="p-4"><p className="font-mono text-xs font-semibold text-accent">Step {i+1}</p><h3 className="mt-1 font-semibold">{t}</h3><p className="mt-1 text-sm leading-relaxed text-ink-soft">{b}</p></Card>
        ))}
      </ol>
      <div className="mt-14 flex flex-wrap items-end justify-between gap-3"><h2 className="font-display text-2xl font-semibold">Plans</h2><Link href="/plans" className="text-sm font-semibold text-accent-deep underline">Monthly and yearly pricing</Link></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {plans.filter(p=>p.slug!=="geo").map(p=>{ const Icon=icons[p.slug]??Globe; return (
          <Card key={p.id} className="flex flex-col p-5"><Icon size={22} className="text-accent" aria-hidden /><h3 className="mt-3 font-display text-xl font-semibold">{p.name}</h3><p className="mt-1 flex-1 text-sm leading-relaxed text-ink-soft">{p.tagline}</p><p className="mt-4"><span className="font-display text-2xl font-semibold">{rupees(p.monthlyPaise)}</span> <span className="text-sm text-ink-soft">/ month</span></p><Link href={`/checkout?plan=${p.slug}&billing=MONTHLY`} className={`${buttonVariants({variant:"outline",size:"sm"})} mt-3`}>Choose {p.name}</Link></Card>);})}
      </div>
      <div className="mt-14 flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-display text-2xl font-semibold">Start from a template</h2><p className="mt-1 max-w-xl text-ink-soft">Basic templates are included with the Website plan. Premium templates can be previewed with your own details and bought separately.</p></div><Link href="/templates" className="text-sm font-semibold text-accent-deep underline">All templates</Link></div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {templates.map(t=>(<div key={t.id}><SitePreview template={t} name="Your Business" services={"Service one\nService two"} content={demoContent(t)} demo /><p className="mt-2 flex items-center gap-2 text-sm font-semibold">{t.name} <Badge tone={t.tier==="PAID"?"inferred":"verified"}>{t.tier==="PAID"?`Paid · ${rupees(t.pricePaise)}`:"Included"}</Badge></p></div>))}
      </div>
      <Card className="mt-14 p-6"><h2 className="font-display text-2xl font-semibold">Built for real use, honest about limits</h2>
        <ul className="mt-3 grid gap-2 text-sm leading-relaxed text-ink-soft sm:grid-cols-2">
          {["Your domain stays in your name.","No invented reviews, prices or results on your website.","Prices shown before checkout; ad spend and message charges stay separate.","Test-mode steps are labelled until payments and domains go live."].map(x=>(<li key={x} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />{x}</li>))}
        </ul>
        <Link href="/contact" className={`${buttonVariants({size:"md"})} mt-5`}>Talk to us first</Link>
      </Card>
    </div>
  );
}

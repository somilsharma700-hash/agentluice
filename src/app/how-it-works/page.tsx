
import Link from "next/link";
import { Card, buttonVariants } from "@/components/ui";
export default function Page(){
  const steps=[
    ["1. Choose a plan","Website, WhatsApp, Social Media or Ads — monthly or yearly. You can start with one service and upgrade the rest later."],
    ["2. Inquiry and order","Your inquiry and order reach the Louis Agent admin dashboard. Our team delivers the service and raises the invoice from there."],
    ["3. Set up your domain","In your client dashboard: use a Louis Agent subdomain, buy a domain, or connect a domain you already own — manual DNS, Namecheap or Cloudflare guidance is included."],
    ["4. Build your website","Pick a template first. Then use fixed prompt suggestions made for that template, generate the site, review and refine it. Our target is a working website in about 9 minutes; domain connection can take longer and we say so plainly."],
    ["5. Go live","The service you bought shows as Active in your dashboard sidebar. Services you have not bought stay visible with an Upgrade button."],
  ];
  return (<div className="py-12"><p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">How it works</p>
    <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">From plan to live website.</h1>
    <div className="mt-8 space-y-4">{steps.map(([t,b])=>(<Card key={t} className="p-6"><h2 className="font-display text-xl font-semibold">{t}</h2><p className="mt-2 max-w-2xl leading-relaxed text-ink-soft">{b}</p></Card>))}</div>
    <Link href="/plans" className={`${buttonVariants({size:"lg"})} mt-8`}>See plans</Link></div>);
}

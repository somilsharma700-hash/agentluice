
import { inquiryAction } from "@/lib/pdf-actions";
import { Card, Notice, inputCls, btnCls } from "@/components/ui";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string,string>> }) {
  const sp = await searchParams;
  return (<div className="mx-auto max-w-2xl py-12">
    <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Contact</p>
    <h1 className="mt-3 font-display text-4xl font-medium tracking-tight">Send an inquiry</h1>
    <p className="mt-3 leading-relaxed text-ink-soft">Tell us about your business and the service you are interested in. Your inquiry reaches our team dashboard and we reply from there.</p>
    <div className="mt-5 space-y-3">{sp.error && <Notice tone="err">{sp.error}</Notice>}{sp.sent && <Notice>Thank you — your inquiry has reached our team.</Notice>}</div>
    <Card className="mt-5"><form action={inquiryAction} className="space-y-4 p-6">
      <div><label htmlFor="c-name" className="block text-sm font-semibold">Your name</label><input id="c-name" name="name" required className={`${inputCls} mt-1.5`} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="c-email" className="block text-sm font-semibold">Email</label><input id="c-email" name="email" type="email" required className={`${inputCls} mt-1.5`} /></div>
        <div><label htmlFor="c-phone" className="block text-sm font-semibold">Phone / WhatsApp</label><input id="c-phone" name="phone" className={`${inputCls} mt-1.5`} /></div>
      </div>
      <div><label htmlFor="c-business" className="block text-sm font-semibold">Business name</label><input id="c-business" name="business" className={`${inputCls} mt-1.5`} /></div>
      <div><label htmlFor="c-interest" className="block text-sm font-semibold">I am interested in</label>
        <select id="c-interest" name="interest" className={`${inputCls} mt-1.5`}><option>Website</option><option>WhatsApp</option><option>Social Media</option><option>Ads</option><option>GEO / AI</option><option>General</option></select></div>
      <div><label htmlFor="c-message" className="block text-sm font-semibold">Message</label><textarea id="c-message" name="message" rows={4} className={`${inputCls} mt-1.5`} placeholder="What does your business do, and what do you need?" /></div>
      <button className={btnCls}>Send inquiry</button>
    </form></Card></div>);
}

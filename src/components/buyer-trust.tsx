import Link from "next/link";
import { cache } from "react";
import { getPublicSettings } from "@/lib/settings";
import { SupportBand, type SupportContact } from "@/components/support-band";
import { LogoMark, LogoWordmark } from "@/components/logo";

/* Buyer-trust contact + tax clarity (docs/59 persona audit), wired to
   the admin-editable business settings (Admin -> Settings) through
   getPublicSettings(). Empty setting = that element is hidden.
   Nothing here invents a phone, WhatsApp number or email — if the
   owner has not entered it, buyers see the contact form only. */

export type PublicSettings = Awaited<ReturnType<typeof getPublicSettings>>;

/** One settings read per request, shared by footer + support bands. */
export const loadPublicSettings = cache(getPublicSettings);

const orNull = (v: string) => (v.trim() ? v.trim() : null);

export function contactFromSettings(s: PublicSettings): SupportContact {
  return {
    phone: orNull(s.phone),
    whatsapp: orNull(s.whatsapp),
    email: orNull(s.email),
    supportHours: orNull(s.supportHours),
    isDemo: s.contactIsDemo,
  };
}

export async function BuyerTrust({ variant = "panel", onContactPage = false }: { variant?: "panel" | "dark" | "compact"; onContactPage?: boolean }) {
  const settings = await loadPublicSettings();
  return <SupportBand contact={contactFromSettings(settings)} variant={variant} onContactPage={onContactPage} />;
}

/* ---------- Price math (totals must match what checkout charges) ----------
   No tax wording is shown on the frontend; these helpers only keep
   every displayed total equal to the amount checkout will charge. */

/** Tax on a catalogue price, mirroring computeTax() in lib/settings:
    inclusive prices already contain the tax; exclusive adds it on top. */
export function taxOnPaise(pricePaise: number, s: PublicSettings): number {
  if (!(s.taxEnabled && s.taxRatePercent > 0) || pricePaise <= 0) return 0;
  const bps = Math.round(s.taxRatePercent * 100);
  return s.taxInclusive
    ? pricePaise - Math.round((pricePaise * 10000) / (10000 + bps))
    : Math.round((pricePaise * bps) / 10000);
}

/** What the buyer actually pays for a catalogue price. */
export const payablePaise = (pricePaise: number, s: PublicSettings) =>
  s.taxInclusive ? pricePaise : pricePaise + taxOnPaise(pricePaise, s);

/* Total-cost clarity: every rupee a buyer can be asked for, in one
   place, with when it is due. Rows are built by the page from live
   plan/template prices and the tax settings above. */
export function TotalCostChecklist({
  title,
  intro,
  rows,
}: {
  title: string;
  intro?: string;
  rows: { label: string; value: string; note?: string }[];
}) {
  return (
    <section aria-label={title} className="panel card-pad">
      <h2 className="display-md">{title}</h2>
      {intro && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">{intro}</p>}
      <dl className="mt-5">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid gap-1 border-t border-line py-3.5 first:border-line-strong sm:grid-cols-[1fr_auto] sm:items-baseline sm:gap-6"
          >
            <dt className="text-[15px] font-medium">
              {row.label}
              {row.note && <span className="mt-0.5 block text-sm font-normal leading-relaxed text-ink-soft">{row.note}</span>}
            </dt>
            <dd className="text-[15px] font-semibold tabular-nums sm:text-right">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ---------- Marketing footer (server-rendered from settings) ----------
   Rendered by the root layout and handed to the client Shell, which
   shows it on marketing routes only. Contact and support hours
   appear only when the owner has entered them in Admin -> Settings. */
export async function SiteFooter() {
  const s = await loadPublicSettings();
  const phone = orNull(s.phone), whatsapp = orNull(s.whatsapp), email = orNull(s.email);
  const col = "flex flex-col text-sm text-ink-soft [&_a]:inline-flex [&_a]:min-h-11 [&_a]:w-fit [&_a]:items-center [&_a:hover]:text-accent-deep";
  const head = "mb-1.5 text-[11px] font-semibold tracking-[0.14em] text-ink-faint uppercase";
  return (
    <footer className="mt-10 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-7xl grid-cols-3 gap-x-4 gap-y-5 px-4 py-6 sm:px-6 md:grid-cols-[2fr_1fr_1fr_1fr] lg:px-8">
        <div className="col-span-3 md:col-span-1">
          <p className="flex items-center gap-2"><LogoMark className="h-8 w-8" /><LogoWordmark className="text-xl" /></p>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-soft">Website, WhatsApp, social media and ads for local businesses, from one dashboard.</p>
          {(phone || whatsapp || email) ? (
            <p className="mt-3 flex flex-wrap gap-x-4 text-sm font-medium">
              {whatsapp && <a className="inline-flex min-h-11 items-center hover:text-accent-deep" href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp {whatsapp}</a>}
              {phone && <a className="inline-flex min-h-11 items-center hover:text-accent-deep" href={`tel:${phone.replace(/[\s()-]/g, "")}`}>Call {phone}</a>}
              {email && <a className="inline-flex min-h-11 items-center hover:text-accent-deep" href={`mailto:${email}`}>{email}</a>}
            </p>
          ) : <p className="mt-3 text-sm text-ink-soft">Questions? <Link href="/contact" className="font-semibold text-accent-deep underline">Send an enquiry</Link> — our team replies.</p>}
        </div>
        <nav aria-label="Product" className={col}><p className={head}>Product</p>
          <Link href="/builder">Website Builder</Link><Link href="/templates">Templates</Link><Link href="/plans">Plans</Link><Link href="/site/demo">Demo website</Link>
        </nav>
        <nav aria-label="Services" className={col}><p className={head}>Services</p>
          <Link href="/whatsapp">WhatsApp</Link><Link href="/social-media">Social Media</Link><Link href="/ads">Ads</Link><Link href="/geo">GEO / AI</Link>
        </nav>
        <nav aria-label="Company" className={col}><p className={head}>Company</p>
          <Link href="/about">About</Link><Link href="/how-it-works">How it works</Link><Link href="/faq">FAQ</Link><Link href="/contact">Contact</Link><Link href="/trust">Trust &amp; support</Link>
        </nav>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 px-4 py-1 text-xs text-ink-soft sm:px-6 lg:px-8 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a:hover]:text-accent-deep">
          <span>© {new Date().getFullYear()} AgentLuice</span>
          <Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/refund">Refunds</Link>
          <span className="ml-auto hidden sm:inline">Made for local businesses in India</span>
        </div>
      </div>
    </footer>
  );
}

import Link from "next/link";
import { cache } from "react";
import { getPublicSettings } from "@/lib/settings";
import { SupportBand, type SupportContact } from "@/components/support-band";

/* Buyer-trust contact + tax clarity (docs/59 persona audit), wired to
   the admin-editable business settings (Admin -> Settings) through
   getPublicSettings(). Empty setting = that element is hidden.
   Nothing here invents a phone, WhatsApp number, email, legal name
   or GST claim — if the owner has not entered it, buyers see the
   contact form and honest "shown before payment" wording only. */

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
    legalName: orNull(s.legalName),
  };
}

export async function BuyerTrust({ variant = "panel" }: { variant?: "panel" | "dark" | "compact" }) {
  const settings = await loadPublicSettings();
  return <SupportBand contact={contactFromSettings(settings)} variant={variant} />;
}

/* ---------- Tax wording, driven by the real tax settings ---------- */

const rateText = (rate: number) => `${String(rate).replace(/\.0$/, "")}%`;

/** GST is actually charged only when enabled with a positive rate —
    the same condition computeTax() uses when creating orders. */
export const taxCharged = (s: PublicSettings) => s.taxEnabled && s.taxRatePercent > 0;

export function taxSummary(s: PublicSettings): { short: string; value: string; note: string } {
  const label = s.taxLabel || "GST";
  if (taxCharged(s) && s.taxInclusive) {
    return {
      short: `${label} ${rateText(s.taxRatePercent)} is included in the prices shown.`,
      value: `${label} ${rateText(s.taxRatePercent)} included`,
      note: `Prices shown already include ${label}. Your invoice splits it out as its own line, so you can see exactly how much of the total is tax.`,
    };
  }
  if (taxCharged(s)) {
    return {
      short: `Plus ${label} ${rateText(s.taxRatePercent)} at checkout, shown as its own line before you pay.`,
      value: `${label} ${rateText(s.taxRatePercent)} added at checkout`,
      note: `${label} is added on top of the plan price and shown as its own line in the order summary before you pay — the total you confirm is the total charged.`,
    };
  }
  return {
    short: `${label} extra if applicable — shown as its own line before you pay, never added after.`,
    value: `${label} extra, if it applies`,
    note: `Prices shown do not include ${label}. If ${label} applies to your order, it appears as its own line at checkout before you pay — never added after payment.`,
  };
}

/** Tax on a catalogue price, mirroring computeTax() in lib/settings:
    inclusive prices already contain the tax; exclusive adds it on top. */
export function taxOnPaise(pricePaise: number, s: PublicSettings): number {
  if (!taxCharged(s) || pricePaise <= 0) return 0;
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
   shows it on marketing routes only. Contact, support hours, legal
   identity and grievance lines appear only when the owner has
   entered them in Admin -> Settings. */
export async function SiteFooter() {
  const s = await loadPublicSettings();
  const phone = orNull(s.phone);
  const whatsapp = orNull(s.whatsapp);
  const email = orNull(s.email);
  const supportHours = orNull(s.supportHours);
  const legalName = orNull(s.legalName);
  const legalAddress = orNull(s.legalAddress);
  const gstin = orNull(s.gstin);
  const grievance = [orNull(s.grievanceName), orNull(s.grievanceEmail), orNull(s.grievancePhone)]
    .filter(Boolean)
    .join(" · ");
  const col = "flex flex-col font-medium [&_a]:inline-flex [&_a]:min-h-11 [&_a]:w-fit [&_a]:items-center [&_a]:rounded-full [&_a]:pr-2 [&_a:hover]:text-paper";
  const head = "meta-label mb-1 text-paper-muted";
  const contactLink = "inline-flex min-h-11 items-center hover:text-paper";
  return (
    <footer className="band-ink mt-24">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 text-sm sm:px-6 md:grid-cols-[2fr_1fr_1fr] lg:px-8">
        <div>
          <p className="font-display text-2xl font-semibold text-paper">
            Louis<span className="text-accent"> Agent</span>
          </p>
          <p className="mt-2 max-w-md leading-relaxed">
            Websites, WhatsApp, social media and ads for local businesses —
            choose a plan, set up your domain, and manage every service from
            one dashboard.
          </p>
          {(phone || whatsapp || email) && (
            <p className="mt-3 flex flex-wrap gap-x-5 font-medium">
              {whatsapp && (
                <a href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className={contactLink}>
                  WhatsApp <span className="ml-1.5 tabular-nums">{whatsapp}</span>
                </a>
              )}
              {phone && (
                <a href={`tel:${phone.replace(/[\s()-]/g, "")}`} className={contactLink}>
                  Call <span className="ml-1.5 tabular-nums">{phone}</span>
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`} className={contactLink}>{email}</a>
              )}
            </p>
          )}
          <p className="mt-3 flex flex-wrap gap-x-5 font-medium [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a:hover]:text-paper">
            <Link href="/contact">Contact</Link>
            <Link href="/trust">Trust &amp; support</Link>
            <Link href="/dashboard/support">Customer support</Link>
          </p>
          <p className="mt-3 max-w-md text-[13px] leading-relaxed">
            Questions before you buy? Ask in Hindi or English
            {phone || whatsapp || email ? " on the number above, or" : " —"} send an inquiry
            from the contact page. We reply within one business day.
            {supportHours ? ` Support hours: ${supportHours}.` : ""}
          </p>
          {(legalName || legalAddress || gstin || grievance) && (
            <div className="mt-4 max-w-md space-y-1 text-[13px] leading-relaxed">
              {legalName && <p>Louis Agent is operated by {legalName}.</p>}
              {legalAddress && <p>{legalAddress}</p>}
              {gstin && <p className="tabular-nums">GSTIN: {gstin}</p>}
              {grievance && <p>Grievance contact: {grievance}</p>}
            </div>
          )}
        </div>
        <nav aria-label="Services" className={col}>
          <p className={head}>Services</p>
          <Link href="/builder">Website Builder</Link>
          <Link href="/templates">Templates</Link>
          <Link href="/plans">Plans</Link>
          <Link href="/whatsapp">WhatsApp</Link>
          <Link href="/social-media">Social Media</Link>
          <Link href="/ads">Ads</Link>
          <Link href="/geo">GEO / AI</Link>
        </nav>
        <nav aria-label="Company" className={col}>
          <p className={head}>Company</p>
          <Link href="/how-it-works">How it works</Link>
          <Link href="/faq">FAQ</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/trust">Trust &amp; support</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/login">Log in</Link>
          <Link href="/signup">Get started</Link>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 px-4 py-2 font-mono text-[11px] tracking-wider text-paper-muted uppercase sm:px-6 lg:px-8 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center">
          <span>© {new Date().getFullYear()} {legalName ?? "Louis Agent"}</span>
          <Link href="/privacy" className="hover:text-paper">Privacy</Link>
          <Link href="/terms" className="hover:text-paper">Terms</Link>
          <Link href="/contact" className="hover:text-paper">Contact</Link>
        </div>
      </div>
    </footer>
  );
}

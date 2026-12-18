import { Phone, MessageCircle } from "lucide-react";

// One renderer, genuinely different layouts per template:
//  classic    — centred hero, service cards (included)
//  editorial  — split hero, numbered services, membership/package/gallery (premium)
//  collection — collection grid first, then story (premium)
//  menu       — dotted-leader menu list (restaurant)
//  grid       — course/service tile grid (coaching, local services)
//  bold       — dark band hero, plan tiles (gym)
// Claimed sections render from content.blocks; empty blocks are hidden on
// published sites and shown as sample text only in template previews.
export type SiteContent = {
  headline?: string; about?: string; servicesIntro?: string; offers?: string;
  faq?: { q: string; a: string }[]; cta?: string;
  blocks?: Record<string, string>; manual?: string[]; priceList?: boolean;
};
type TemplateLike = {
  palette: string; surface: string; name: string; category: string;
  layout?: string; sections?: string;
};

const SAMPLE_BLOCKS: Record<string, string> = {
  Memberships: "Monthly membership for regular clients — your plans and prices appear here.",
  Packages: "Package cards for occasions and monthly care, described in your words.",
  Gallery: "A gallery of your work, added with our team.",
  Collections: "Your collections, each with a short description and WhatsApp ordering.",
  "New arrivals": "The latest pieces in store, updated as stock changes.",
  Batches: "Batch days and timings for each course.",
  Trainers: "Your trainers and what they specialise in.",
  Plans: "Membership plans with prices you set.",
  Courses: "Courses you run, by class and subject.",
  Treatments: "Treatments you offer, explained clearly.",
  "Menu highlights": "Signature dishes your customers come back for.",
  Bridal: "Bridal and occasion packages, described in your words.",
  "Timings & location": "Opening hours and how to reach you.",
  "Meet your doctor": "A short introduction to your doctor.",
  "Demo class": "Demo class details and how to book a seat.",
  "Free trial": "Trial session details and how to book.",
  "Service area": "Areas you cover for home visits.",
};

export function SitePreview({ template, name, category, city, phone, whatsapp, services, content, demo }: {
  template: TemplateLike;
  name: string; category?: string; city?: string; phone?: string; whatsapp?: string;
  services?: string; content: SiteContent; demo?: boolean;
}) {
  const layout = template.layout ?? "classic";
  const serviceList = (services || "").split("\n").map((x) => x.trim()).filter(Boolean);
  const wa = (whatsapp || phone || "").replace(/[^0-9]/g, "");
  const waText = encodeURIComponent(`Hello ${name}, I found your website and want to enquire.`);
  const sections: string[] = (() => {
    try { return template.sections ? JSON.parse(template.sections) : []; } catch { return []; }
  })();
  const blockNames = sections.filter((s) => SAMPLE_BLOCKS[s] !== undefined);
  const blocks = blockNames
    .map((s) => ({ title: s, text: content.blocks?.[s]?.trim() || (demo ? SAMPLE_BLOCKS[s] : "") }))
    .filter((b) => b.text);

  const ctaRow = (
    <div className="mt-5 flex flex-wrap gap-2">
      {wa && (
        <a href={`https://wa.me/${wa}?text=${waText}`} className="inline-flex min-h-11 items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold text-white" style={{ background: template.palette }}>
          <MessageCircle size={15} aria-hidden /> {content.cta || "Book on WhatsApp"}
        </a>
      )}
      {phone && (
        <a href={`tel:${phone.replace(/[^+0-9]/g, "")}`} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong bg-white px-4 py-2 text-sm font-semibold text-ink">
          <Phone size={15} aria-hidden /> {phone}
        </a>
      )}
    </div>
  );

  const servicesBlock = serviceList.length > 0 && (
    <div className="mt-8">
      <h3 className="font-display text-xl font-semibold text-ink">{content.servicesIntro || "Our services"}</h3>
      {layout === "menu" || content.priceList ? (
        <ul className="mt-3 space-y-2">
          {serviceList.map((s) => {
            const [label, price] = s.split(/\s+[—-]\s+/);
            return (
              <li key={s} className="flex items-baseline gap-2 text-sm text-ink">
                <span className="font-medium">{label}</span>
                <span className="flex-1 border-b border-dotted border-line-strong" aria-hidden />
                {price && <span className="font-semibold">{price}</span>}
              </li>
            );
          })}
        </ul>
      ) : layout === "editorial" ? (
        <ol className="mt-3 divide-y divide-line border-y border-line">
          {serviceList.map((s, i) => (
            <li key={s} className="flex items-baseline gap-4 py-3 text-sm text-ink">
              <span className="font-mono text-xs" style={{ color: template.palette }}>{String(i + 1).padStart(2, "0")}</span>
              <span className="font-medium">{s}</span>
            </li>
          ))}
        </ol>
      ) : (
        <ul className={`mt-3 grid gap-2 ${layout === "bold" ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
          {serviceList.map((s) => (
            <li key={s} className={`rounded-md border border-line px-4 py-3 text-sm font-medium text-ink ${layout === "bold" ? "bg-ink text-paper" : "bg-white/70"}`}>{s}</li>
          ))}
        </ul>
      )}
    </div>
  );

  const blocksBlock = blocks.length > 0 && (
    <div className={`mt-8 grid gap-3 ${layout === "collection" ? "sm:grid-cols-2" : ""}`}>
      {blocks.map((b) => (
        <section key={b.title} className="rounded-md border border-line bg-white/70 px-4 py-4">
          <h3 className="font-display text-lg font-semibold text-ink">{b.title}</h3>
          <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-ink-soft">{b.text}</p>
        </section>
      ))}
    </div>
  );

  const offersBlock = content.offers?.trim() ? (
    <div className="mt-8 rounded-md border border-dashed px-4 py-3 text-sm text-ink" style={{ borderColor: template.palette }}>
      <strong>Offers:</strong> {content.offers}
    </div>
  ) : null;

  const faqBlock = content.faq?.length ? (
    <div className="mt-8 space-y-3">
      <h3 className="font-display text-xl font-semibold text-ink">Common questions</h3>
      {content.faq.map((f) => (
        <div key={f.q} className="rounded-md border border-line bg-white/70 px-4 py-3">
          <p className="text-sm font-semibold text-ink">{f.q}</p>
          <p className="mt-1 text-sm text-ink-soft">{f.a}</p>
        </div>
      ))}
    </div>
  ) : null;

  const heroText = (
    <>
      <p className="font-mono text-[11px] font-semibold tracking-[0.18em] uppercase" style={{ color: template.palette }}>
        {category || template.category}{city ? ` · ${city}` : ""}
      </p>
      <h2 className={`mt-2 font-display leading-tight font-medium tracking-tight text-ink ${layout === "bold" ? "text-4xl uppercase" : "text-3xl"}`}>
        {content.headline || name}
      </h2>
      {content.about && <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">{content.about}</p>}
      {ctaRow}
    </>
  );

  return (
    <div className="overflow-hidden rounded-lg border border-line shadow-sm" style={{ background: template.surface }}>
      <div className="flex items-center justify-between px-5 py-3 text-white" style={{ background: template.palette }}>
        <p className="font-display text-lg font-semibold">{name}</p>
        <p className="hidden text-xs font-medium opacity-90 sm:block">{category || template.category}{city ? ` · ${city}` : ""}</p>
      </div>
      {layout === "editorial" ? (
        <div className="px-5 py-8 sm:px-8">
          <div className="grid gap-6 md:grid-cols-[3fr_2fr]">
            <div>{heroText}</div>
            <div className="rounded-md px-5 py-5 text-white" style={{ background: template.palette }}>
              <p className="font-display text-xl font-semibold">{name}</p>
              <p className="mt-2 text-sm leading-relaxed opacity-90">
                {category || template.category}{city ? ` in ${city}` : ""}. Memberships, packages and appointments — message us to plan your visit.
              </p>
              {phone && <p className="mt-3 text-sm font-semibold">{phone}</p>}
            </div>
          </div>
          {servicesBlock}{blocksBlock}{offersBlock}{faqBlock}
        </div>
      ) : layout === "collection" ? (
        <div className="px-5 py-8 sm:px-8">
          {heroText}
          {blocksBlock}
          {servicesBlock}{offersBlock}{faqBlock}
        </div>
      ) : layout === "bold" ? (
        <div>
          <div className="bg-ink px-5 py-8 text-paper sm:px-8">
            <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-paper/70 uppercase">
              {category || template.category}{city ? ` · ${city}` : ""}
            </p>
            <h2 className="mt-2 font-display text-4xl leading-tight font-semibold tracking-tight uppercase">{content.headline || name}</h2>
            {content.about && <p className="mt-3 max-w-2xl leading-relaxed text-paper/80">{content.about}</p>}
            {ctaRow}
          </div>
          <div className="px-5 py-6 sm:px-8">{servicesBlock}{blocksBlock}{offersBlock}{faqBlock}</div>
        </div>
      ) : (
        <div className="px-5 py-8 sm:px-8">
          {heroText}
          {servicesBlock}{blocksBlock}{offersBlock}{faqBlock}
        </div>
      )}
      {demo && (
        <p className="border-t border-line px-5 py-3 text-xs text-ink-soft sm:px-8">
          Sample preview — your business name, services and details replace this text.
        </p>
      )}
    </div>
  );
}

const SAMPLE_SERVICES: Record<string, string> = {
  "Salon & Spa": "Haircut\nHair colour\nFacial & clean-up",
  "Restaurant & Café": "Masala dosa — ₹149\nFilter coffee — ₹60\nFamily thali — ₹299",
  "Clinic & Dental": "General consultation\nDental cleaning\nHealth check-up",
  "Coaching & Classes": "Class 10 Maths\nClass 12 Physics\nSpoken English",
  "Boutique & Fashion": "Everyday kurtis\nFestive collection\nCustom stitching",
  "Gym & Fitness": "Monthly plan\nQuarterly plan\nPersonal training",
  "Home & Local Services": "Home cleaning\nPlumbing visit\nAppliance repair",
};
export const sampleServices = (category: string) =>
  SAMPLE_SERVICES[category] ?? "Our main service\nSecond service\nThird service";

const SAMPLE_BUSINESS: Record<string, { name: string; headline: string; about: string }> = {
  "Salon & Spa": { name: "Glow Studio Salon", headline: "Glow Studio Salon — hair, skin and bridal care in Jaipur", about: "A neighbourhood salon for haircuts, colour and facials. Walk in or book on WhatsApp — we confirm your time before you come." },
  "Restaurant & Café": { name: "Annapurna Café", headline: "Annapurna Café — fresh South Indian food in Jaipur", about: "Dosas, filter coffee and family thalis, made fresh through the day. Message us on WhatsApp to book a table." },
  "Clinic & Dental": { name: "SmileCare Dental", headline: "SmileCare Dental — gentle dental care in Jaipur", about: "Cleaning, fillings and check-ups with clear pricing before treatment begins. Call or message us for an appointment." },
  "Coaching & Classes": { name: "Achievers Coaching", headline: "Achievers Coaching — Classes 9 to 12 in Jaipur", about: "Maths and Science batches with weekly tests and personal attention. Book a free demo class to meet the teachers." },
  "Boutique & Fashion": { name: "Rang Boutique", headline: "Rang Boutique — kurtis and festive wear in Jaipur", about: "Everyday kurtis, festive collections and custom stitching. See a piece you like? Order on WhatsApp." },
  "Gym & Fitness": { name: "IronWorks Gym", headline: "IronWorks Gym — train strong in Jaipur", about: "Strength training, personal coaching and flexible plans. Your first trial session is on us." },
  "Home & Local Services": { name: "Seva Home Services", headline: "Seva Home Services — cleaning and repairs in Jaipur", about: "Home cleaning, plumbing and appliance repair by verified local professionals. Call for a same-week visit." },
};
export const sampleBusiness = (category: string) =>
  SAMPLE_BUSINESS[category] ?? { name: "Your Business", headline: "Your business, clearly presented", about: "Your business details replace this sample text in the builder." };
export const demoContent = (t: { category: string; name?: string }): SiteContent => {
  const b = sampleBusiness(t.category);
  return {
    headline: b.headline, about: b.about,
    servicesIntro: "Our services", offers: "", faq: [], cta: "Book on WhatsApp", blocks: {},
  };
};

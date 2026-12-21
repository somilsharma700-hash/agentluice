import Image from "next/image";
import { Phone, MessageCircle, ArrowUpRight, Plus, Clock, MapPin, Navigation, BadgePercent } from "lucide-react";
import { waLink, offerWaLink, directionsLink, mapsEmbedSrc } from "@/lib/site-visit";
import { OpenNowBadge, GalleryLightbox, EnquiryForm, StickyVisitBar } from "@/components/site-visit-bits";

// One renderer, genuinely different layouts per template:
//  classic    — split hero with art panel, priced service rows (included)
//  editorial  — oversized serif, tall art column, numbered services (premium)
//  collection — collection tiles first, then story (premium)
//  menu       — centred masthead, dotted-leader menu list (restaurant)
//  grid       — tile-grid hero and service tiles (coaching, local services)
//  bold       — dark poster hero, plan tiles (gym)
// Every preview carries a real site nav, CSS-art hero imagery per category,
// priced rows, gallery tiles and a footer, so it reads as a designed website
// rather than a wireframe. Container queries (@md/@lg) make the mobile
// preview toggle reflow the site itself, not just shrink the frame.
// Claimed sections render from content.blocks; empty blocks are hidden on
// published sites and shown as sample text only in template previews.
export type SiteContent = {
  headline?: string; about?: string; servicesIntro?: string; offers?: string;
  faq?: { q: string; a: string }[]; cta?: string;
  blocks?: Record<string, string>; manual?: string[]; priceList?: boolean; sectionOrder?: string[];
  /** Set only on the seeded AgentLuice demo site: honest demo label. */
  demoLabel?: string;
};
type TemplateLike = {
  palette: string; surface: string; name: string; category: string;
  layout?: string; sections?: string; slug?: string;
};

const SAMPLE_BLOCKS: Record<string, string> = {
  Memberships: "Glow Monthly — one facial and one hair spa every month, for regulars.\nFamily plan — shared visits for two, billed once a month.\nYour plans and prices replace this text.",
  Packages: "Bridal party — hair and makeup for the bride plus two guests.\nMonthly care — haircut, clean-up and head massage in one visit.\nPackage details and prices are yours to set.",
  Gallery: "Recent work from the chair, the kitchen and the shop floor — your uploaded photos appear here.",
  Collections: "Everyday wear — kurtis and co-ords for work and home.\nFestive rail — richer fabrics and embroidery for occasions.\nOrder any piece on WhatsApp.",
  "New arrivals": "This week's rail — fresh prints and festive pieces, updated as stock changes.",
  Batches: "Class 10 Maths — Mon, Wed, Fri · 5–6 pm\nClass 12 Physics — Tue, Thu, Sat · 6–7 pm\nClass 9 Science — Mon, Wed, Fri · 4–5 pm\nSpoken English — Sat, Sun · 11 am–12 pm",
  Trainers: "Head coach — strength and conditioning.\nYoga instructor — morning mobility and breathwork batches.\nYour trainers are introduced by name here, from details you provide.",
  Plans: "Monthly — full gym access.\nQuarterly — for regulars who train through the season.\nPersonal training — one-to-one coaching and a diet chart.\nYour plans and prices replace this text.",
  Courses: "Classes 9–10 — Maths and Science with weekly tests.\nClasses 11–12 — Physics, Chemistry and Maths.\nSpoken English — weekend batches for students and working adults.",
  Treatments: "Cleaning and polishing — removes tartar and stains.\nFillings and root canal — explained, with the price, before we start.\nBraces and aligners — assessment first, plan in writing.",
  "Menu highlights": "Masala dosa — crisp, with coconut chutney and sambar.\nFamily thali — rice, dal, two sabzi, roti and sweet.\nFilter coffee — strong, frothy, all day.",
  Bridal: "Bridal makeup, hair and draping — trial session before the day.\nParty makeup for family and guests.\nBook your date early in wedding season.",
  "Timings & location": "Mon–Sat · 10 am – 8 pm\nSunday · 11 am – 6 pm\nJaipur — message us on WhatsApp for the exact location and directions.",
  "Meet your doctor": "Your doctor's name, qualifications and years of practice appear here, written from details you provide — patients meet a person, not a logo.",
  "Trial class": "Sit in on a real batch before you join. Message us on WhatsApp with the class and subject, and we will confirm your seat and timing.",
  "Free trial": "One full workout on us — meet a trainer, try the equipment, then decide. Message us on WhatsApp to book your trial slot.",
  "Service area": "Malviya Nagar\nVaishali Nagar\nMansarovar\nC-Scheme\nRaja Park\nJagatpura",
};

/* ---------- CSS art, one motif per trade ---------- */

const MOTIF_WORD: Record<string, string> = {
  "Salon & Spa": "hair · skin · bridal",
  "Restaurant & Café": "fresh, all day",
  "Clinic & Dental": "care, explained clearly",
  "Coaching & Classes": "learn · practise · score",
  "Boutique & Fashion": "the new rail",
  "Gym & Fitness": "train",
  "Home & Local Services": "at your door",
};

/* Sample photography per category — all 7 categories photographed.
   Template previews and the labelled demo site only. A real
   customer's published site never shows it (must not wear stock).
   Sources recompressed 2026-12-19 to <250KB each (max 1600px,
   WebP q72; 4.3MB -> 940KB total). Customer-uploaded photos
   (SitePreview `photos`) always win over sample/CSS art and are
   the only photos a published site ever shows. */
// Sample photos are served by the /samples/[file] route handler.
// next/image optimizer could not fetch them on the deployed origin
// (direct /samples/*.webp loads, preview broken) — every sample
// <Image> must stay unoptimized. Guarded in scripts/smoke.mjs.
export const TEMPLATE_PHOTO: Record<string, string> = { "salon-signature": "/samples/salon-signature.webp" };
export const SAMPLE_PHOTO: Record<string, string> = {
  "Salon & Spa": "/samples/salon.webp",
  "Restaurant & Café": "/samples/restaurant.webp",
  "Clinic & Dental": "/samples/clinic.webp",
  "Coaching & Classes": "/samples/coaching.webp",
  "Boutique & Fashion": "/samples/boutique.webp",
  "Gym & Fitness": "/samples/gym.webp",
  "Home & Local Services": "/samples/services.webp",
};
/* Muddy legacy palettes (user verdict 2026-12-20: brown = ganda) remapped
   at render so live DB template rows update without a reseed. */
const LEGACY_PALETTE: Record<string, string> = {
  "#7a4a2b": "#17493a", "#8f3b2c": "#7f1d2d", "#9a5b00": "#0f4c81",
};
const LEGACY_SURFACE: Record<string, string> = {
  "#fffaf3": "#f6f4ec", "#fffaf5": "#fbf7f2", "#fffdf5": "#f5f8fc",
};
const paletteOf = (t: TemplateLike) => LEGACY_PALETTE[t.palette.toLowerCase()] ?? t.palette;
const surfaceOf = (t: TemplateLike) => LEGACY_SURFACE[t.surface.toLowerCase()] ?? t.surface;
const PHOTO_POSITION = ["50% 50%", "50% 22%", "32% 60%", "68% 38%"];

function Art({ category, palette, variant = 0, className = "", word = true, photo = false, photoSrc, photoAlt = "", slug, priority = false, sampleAlt }: {
  category: string; palette: string; variant?: number; className?: string; word?: boolean; photo?: boolean;
  photoSrc?: string; photoAlt?: string; slug?: string; priority?: boolean;
  /** Descriptive alt for the sample photo (template thumbnails). When
   *  set, the photo is exposed to assistive tech with this text;
   *  without it the sample photo stays decorative (alt="") because
   *  surrounding preview text already describes it. */
  sampleAlt?: string;
}) {
  const mix = (pct: number, base = "white") => `color-mix(in srgb, ${palette} ${pct}%, ${base})`;
  const label = MOTIF_WORD[category] ?? category.toLowerCase();
  const v = variant % 4;
  const src = photoSrc ?? (photo ? (slug ? TEMPLATE_PHOTO[slug] : undefined) ?? SAMPLE_PHOTO[category] : undefined);
  if (src) {
    return (
      <div aria-hidden={!photoSrc && !sampleAlt ? true : undefined} className={`relative overflow-hidden ${className}`} style={{ background: mix(14) }}>
        {photoSrc ? (
          // Customer upload: unknown dimensions, served by our media
          // routes — plain img avoids the optimizer fetching private URLs.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoSrc} alt={photoAlt} loading={variant === 0 ? "eager" : "lazy"}
            className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: PHOTO_POSITION[v] }} />
        ) : (
          <Image unoptimized src={src} alt={sampleAlt ?? ""} fill sizes="(max-width: 768px) 100vw, 640px" priority={priority}
            fetchPriority={priority ? "high" : undefined}
            className="object-cover" style={{ objectPosition: PHOTO_POSITION[v] }} />
        )}
        {/* Scrim only behind the word label; a blanket 40% black
            gradient read as a solid black band on live photos. */}
        {word && <span className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/35 to-transparent" />}
        {word && (
          <span aria-hidden className="absolute bottom-[7%] left-[7%] font-display text-[clamp(1.05rem,3.4cqw,1.5rem)] text-white italic">
            {label}
          </span>
        )}
      </div>
    );
  }
  return (
    <div aria-hidden className={`relative overflow-hidden ${className}`} style={{ background: mix(14) }}>
      {/* layered colour fields, shifted per variant so tiles never repeat */}
      <div className="absolute rounded-full" style={{
        width: "72%", paddingTop: "72%", right: v % 2 ? "auto" : "-18%", left: v % 2 ? "-18%" : "auto",
        top: v < 2 ? "-30%" : "auto", bottom: v < 2 ? "auto" : "-34%", background: mix(34),
      }} />
      <div className="absolute rounded-full" style={{
        width: "46%", paddingTop: "46%", left: v % 2 ? "auto" : "-10%", right: v % 2 ? "-10%" : "auto",
        bottom: "-22%", background: mix(58),
      }} />
      {category === "Restaurant & Café" ? (
        <>
          <div className="absolute top-1/2 left-1/2 aspect-square w-[58%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed" style={{ borderColor: mix(55) }} />
          <div className="absolute top-1/2 left-1/2 aspect-square w-[42%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/85 shadow-sm" />
          <div className="absolute top-1/2 left-1/2 aspect-square w-[24%] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: mix(72) }} />
        </>
      ) : category === "Gym & Fitness" ? (
        <div className="absolute inset-0" style={{
          backgroundImage: `repeating-linear-gradient(-48deg, transparent 0 26px, ${mix(30)} 26px 28px)`,
        }} />
      ) : category === "Boutique & Fashion" ? (
        <div className="absolute inset-x-[12%] top-0 bottom-0 flex items-stretch justify-between">
          {[64, 34, 82, 46, 70].map((h, i) => (
            <div key={i} className="w-[13%] rounded-b-full" style={{ height: `${h}%`, background: mix(38 + i * 13) }} />
          ))}
        </div>
      ) : category === "Coaching & Classes" ? (
        <>
          <div className="absolute inset-0" style={{
            backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 27px, ${mix(32)} 27px 28px)`,
          }} />
          <span className="absolute right-[8%] bottom-[6%] font-display text-[clamp(2.4rem,9cqw,4.5rem)] leading-none font-semibold" style={{ color: mix(78, "black") }}>9–12</span>
        </>
      ) : category === "Clinic & Dental" ? (
        <div className="absolute inset-0 grid grid-cols-4 place-items-center p-[10%]">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="relative block h-5 w-5 opacity-70">
              <span className="absolute top-1/2 left-0 h-[5px] w-full -translate-y-1/2 rounded-full" style={{ background: mix(65) }} />
              <span className="absolute top-0 left-1/2 h-full w-[5px] -translate-x-1/2 rounded-full" style={{ background: mix(65) }} />
            </span>
          ))}
        </div>
      ) : category === "Home & Local Services" ? (
        <div className="absolute inset-x-[10%] bottom-[16%] flex items-end justify-between">
          {[52, 78, 40, 66].map((h, i) => (
            <div key={i} className="relative w-[19%]" style={{ height: `${h * 1.6}px` }}>
              <div className="absolute inset-x-0 top-0 aspect-square rotate-45 rounded-[4px]" style={{ background: mix(55 + i * 10) }} />
              <div className="absolute inset-x-[14%] top-[26%] bottom-0" style={{ background: mix(30 + i * 12) }} />
            </div>
          ))}
        </div>
      ) : (
        /* salon + fallback: arched doorways, the classic salon interior */
        <div className="absolute inset-x-[10%] bottom-0 flex items-end justify-between">
          {[62, 92, 74].map((h, i) => (
            <div key={i} className="w-[27%] rounded-t-full border-[3px] border-b-0"
              style={{ height: `${h * 1.9}px`, borderColor: mix(52 + i * 14), background: i === 1 ? mix(40) : "transparent" }} />
          ))}
        </div>
      )}
      {word && (
        <span aria-hidden className={`absolute bottom-[7%] left-[7%] font-display text-[clamp(1.05rem,3.4cqw,1.5rem)] italic ${category === "Gym & Fitness" ? "font-sans font-extrabold tracking-[0.28em] uppercase not-italic" : ""}`}
          style={{ color: mix(80, "black") }}>
          {label}
        </span>
      )}
    </div>
  );
}

function GalleryTiles({ category, palette, captions, photo = false, photos, name = "", slug, interactive = false }: {
  category: string; palette: string; captions: string[]; photo?: boolean; photos?: string[]; name?: string; slug?: string;
  /** Published site only: customer photos open in a lightbox. */
  interactive?: boolean;
}) {
  if (photos?.length && interactive) {
    return <GalleryLightbox photos={photos} name={name} palette={palette} />;
  }
  if (photos?.length) {
    // The customer's own photos (hero photo excluded by caller).
    return (
      <div className="grid grid-cols-2 gap-2.5 @lg:grid-cols-4">
        {photos.slice(0, 8).map((src, i) => (
          <figure key={src} className={photos.length === 1 ? "col-span-2 @lg:col-span-4" : i % 2 ? "@lg:mt-6" : ""}>
            <Art category={category} palette={palette} variant={i + 1} word={false} photoSrc={src}
              photoAlt={name ? `${name} — photo ${i + 2}` : `Business photo ${i + 2}`}
              className={`w-full rounded-xl ${photos.length === 1 ? "aspect-[16/10] @lg:aspect-[21/8]" : i % 2 ? "aspect-[4/5]" : "aspect-[4/4.4]"}`} />
            <figcaption className="mt-1.5 flex items-baseline justify-between gap-2 text-xs font-medium text-ink-soft">
              <span className="truncate">{captions[i] ?? name}</span>
              <span aria-hidden className="font-mono text-[11px]" style={{ color: palette }}>{String(i + 2).padStart(2, "0")}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    );
  }
  if (photo && SAMPLE_PHOTO[category]) {
    /* One wide tile, cropped differently from the hero — never the same
       photo repeated as a four-tile "gallery". Captions stay as text. */
    return (
      <figure>
        <Art category={category} palette={palette} variant={2} word={false} photo slug={slug}
          className="aspect-[16/8] w-full rounded-xl @lg:aspect-[21/8]" />
        {captions.length > 0 && (
          <figcaption className="mt-2.5 flex flex-wrap gap-1.5">
            {[...new Set(captions.filter(Boolean))].slice(0, 4).map((cap) => (
              <span key={cap} className="rounded-full border px-2.5 py-1 text-xs font-medium text-ink-soft" style={{ borderColor: `color-mix(in srgb, ${palette} 28%, white)` }}>{cap}</span>
            ))}
          </figcaption>
        )}
      </figure>
    );
  }
  const tiles = [...new Set(captions.filter(Boolean))].slice(0, 4);
  if (tiles.length === 0) return null;
  return (
    <div className="grid grid-cols-2 gap-2.5 @lg:grid-cols-4">
      {tiles.map((cap, i) => (
        <figure key={i} className={i % 2 ? "@lg:mt-6" : ""}>
          <Art category={category} palette={palette} variant={i} word={i === 0} photo={photo}
            className={`w-full rounded-xl ${i % 2 ? "aspect-[4/5]" : "aspect-[4/4.4]"}`} />
          <figcaption className="mt-1.5 flex items-baseline justify-between gap-2 text-xs font-medium text-ink-soft">
            <span className="truncate">{cap}</span>
            <span aria-hidden className="font-mono text-[11px]" style={{ color: palette }}>{String(i + 1).padStart(2, "0")}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/* ---------- the site itself ---------- */

const parseService = (s: string) => {
  const m = s.split(/\s+—\s+/);
  if (m.length > 1) return { label: m[0], price: m.slice(1).join(" — ") };
  const h = s.match(/^(.+?)\s+-\s+(₹.+)$/);
  return h ? { label: h[1], price: h[2] } : { label: s, price: "" };
};

export function SitePreview({ template, name, category, city, phone, whatsapp, services, content, demo, photos, semanticHeadings = false, editorEmptyHints = false, subdomain, enquiryAction, enquiryState, enquiryDemo = false }: {
  template: TemplateLike;
  name: string; category?: string; city?: string; phone?: string; whatsapp?: string;
  services?: string; content: SiteContent; demo?: boolean;
  /** Customer-uploaded photo URLs, upload order: first = hero, rest = gallery. */
  photos?: string[];
  /** True only on the published customer site, where this IS the page:
      hero is the h1 and sections are h2. Embedded previews (marketing,
      template detail, builder) demote demo headings to aria-hidden <p>
      so they never pollute the host page outline. */
  semanticHeadings?: boolean;
  /** Builder only: labelled hints where a section is still empty, so a
      blank draft never looks broken. Never set on published/demo. */
  editorEmptyHints?: boolean;
  /** Published site only: enquiry form posts here (-> CRM lead). */
  subdomain?: string;
  enquiryAction?: (formData: FormData) => Promise<void>;
  enquiryState?: { sent?: boolean; error?: string };
  enquiryDemo?: boolean;
}) {
  const published = semanticHeadings && !demo;
  /* Sample photography: template previews + the labelled demo site.
     A real customer's published site still never wears stock imagery. */
  const samplePhotos = demo || Boolean(content.demoLabel);
  /* Published hero always carries a photo: the customer's own first,
     otherwise the template's photo — never a bare CSS-art panel. */
  const heroSample = samplePhotos || published;
  const HeroHeading = semanticHeadings ? "h1" : "p";
  const SectionHeadingTag = semanticHeadings ? "h2" : "p";
  const headingHidden = semanticHeadings ? undefined : true;
  const heroPhoto = photos?.[0];
  const galleryPhotos = photos?.slice(1) ?? [];
  const layout = template.layout ?? "classic";
  const P = paletteOf(template);
  const cat = category || template.category;
  const mix = (pct: number, base = "white") => `color-mix(in srgb, ${P} ${pct}%, ${base})`;
  const dark = mix(84, "black");
  const serviceList = (services || "").split("\n").map((x) => x.trim()).filter(Boolean).map(parseService);
  const wa = (whatsapp || phone || "").replace(/[^0-9]/g, "");
  const waHref = waLink(whatsapp || phone || "", name, cat);
  const sections: string[] = (() => {
    try { return template.sections ? JSON.parse(template.sections) : []; } catch { return []; }
  })();
  const templateBlocks = sections.filter((s) => SAMPLE_BLOCKS[s] !== undefined);
  const ordered = (content.sectionOrder ?? []).filter((s, i, a) => templateBlocks.includes(s) && a.indexOf(s) === i);
  const blockNames = [...ordered, ...templateBlocks.filter((s) => !ordered.includes(s))];
  const blocks = blockNames
    .map((s) => ({ title: s, text: content.blocks?.[s]?.trim() || (demo ? SAMPLE_BLOCKS[s] : "") }))
    .filter((b) => b.text);
  const hasGalleryBlock = blocks.some((b) => b.title === "Gallery");
  const timingLines = (blocks.find((b) => b.title === "Timings & location")?.text ?? "")
    .split("\n").map((x) => x.trim()).filter(Boolean);
  const addressLine = timingLines.filter((l) => !/\d\s*(?::\d{2})?\s*(?:am|pm)\b/i.test(l) && !/\b(?:mon|tue|wed|thu|fri|sat|sun)(?:day)?\b/i.test(l)).join(" ");
  const directions = directionsLink(name, addressLine, city ?? "");
  const navItems = [...new Set(["Services", "About", ...blocks.map((b) => b.title).slice(0, 2), "Contact"])];

  const navLink = (item: string, tone: "dark" | "light" = "dark") => {
    const cls = `inline-flex min-h-11 items-center text-[13px] font-medium whitespace-nowrap transition-opacity hover:opacity-70 ${tone === "light" ? "text-white/85" : "text-ink-soft"}`;
    return demo
      ? <span key={item} className={cls}>{item}</span>
      : <a key={item} href={`#${item.toLowerCase().replace(/[^a-z]+/g, "-")}`} className={cls}>{item}</a>;
  };

  const ctaRow = (tone: "dark" | "light" = "dark") => (
    <div className="mt-6 flex flex-wrap items-center gap-2.5">
      {wa ? (
        <a href={waHref} target="_blank" rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-transform hover:-translate-y-px"
          style={{ background: tone === "light" ? "#fff" : P, color: tone === "light" ? dark : "#fff" }}>
          <MessageCircle size={15} aria-hidden /> {content.cta || "Book on WhatsApp"}
        </a>
      ) : demo || enquiryDemo ? (
        <span role="button" aria-disabled="true" aria-label={`${content.cta || "Book on WhatsApp"} (switched off on this demo website)`}
          className="inline-flex min-h-11 cursor-not-allowed items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold opacity-60 saturate-50 shadow-sm"
          style={{ background: tone === "light" ? "#fff" : P, color: tone === "light" ? dark : "#fff" }}>
          <MessageCircle size={15} aria-hidden /> {content.cta || "Book on WhatsApp"}
        </span>
      ) : null}
      {phone && !published ? (
        <a href={`tel:${phone.replace(/[^+0-9]/g, "")}`}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold ${tone === "light" ? "border-white/40 text-white" : "border-line-strong bg-white/80 text-ink"}`}>
          <Phone size={15} aria-hidden /> {phone}
        </a>
      ) : demo ? (
        <span role="button" aria-disabled="true" aria-label="Call us (switched off on this demo website)"
          className={`inline-flex min-h-11 cursor-not-allowed items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold opacity-60 saturate-50 ${tone === "light" ? "border-white/40 text-white" : "border-line-strong bg-white/80 text-ink"}`}>
          <Phone size={15} aria-hidden /> Call us
        </span>
      ) : null}
    </div>
  );

  const eyebrow = (tone: "dark" | "light" = "dark") => (
    <p className="flex items-center gap-2.5 font-mono text-[11px] font-semibold tracking-[0.2em] uppercase"
      style={{ color: tone === "light" ? "rgba(255,255,255,.75)" : P }}>
      <span aria-hidden className="inline-block h-px w-7" style={{ background: tone === "light" ? "rgba(255,255,255,.6)" : P }} />
      {cat}{city ? ` · ${city}` : ""}
    </p>
  );

  const headlineCls = layout === "bold"
    ? "font-sans text-[clamp(2.3rem,7.5cqw,4.4rem)] leading-[0.98] font-extrabold tracking-tight uppercase"
    : layout === "editorial" || layout === "collection"
      ? "font-display text-[clamp(2.1rem,6.8cqw,3.9rem)] leading-[1.04] font-medium tracking-tight"
      : "font-display text-[clamp(1.95rem,5.8cqw,3.3rem)] leading-[1.08] font-medium tracking-tight";

  const heroCopy = (tone: "dark" | "light" = "dark") => (
    <div data-edit-section="Hero">
      {eyebrow(tone)}
      <HeroHeading aria-hidden={headingHidden} className={`mt-4 ${headlineCls} ${tone === "light" ? "text-white" : "text-ink"}`}>
        {content.headline || name}
      </HeroHeading>
      {content.about && (
        <p className={`mt-4 max-w-xl text-[15px] leading-relaxed @lg:text-base ${tone === "light" ? "text-white/80" : "text-ink-soft"}`}>
          {content.about}
        </p>
      )}
      {ctaRow(tone)}
      {published && timingLines.length > 0 && (
        <p className="mt-4"><OpenNowBadge lines={timingLines} palette={P} /></p>
      )}
    </div>
  );

  const sectionHead = (index: number, title: string, note?: string) => (
    <div className="flex flex-wrap items-end justify-between gap-2 border-t pt-6" style={{ borderColor: mix(26) }}>
      <div>
        <p className="font-mono text-[11px] font-semibold tracking-[0.2em]" style={{ color: P }}>
          {String(index).padStart(2, "0")}
        </p>
        <SectionHeadingTag aria-hidden={headingHidden} className="mt-1 font-display text-[clamp(1.4rem,3.6cqw,2rem)] leading-tight font-semibold text-ink">{title}</SectionHeadingTag>
      </div>
      {note && <p className="max-w-[280px] text-left text-xs leading-relaxed text-ink-soft @md:text-right">{note}</p>}
    </div>
  );

  const servicesBlock = serviceList.length > 0 && (
    <section {...(!demo ? { id: "services" } : {})} data-edit-section="Services" className="scroll-mt-6">
      {sectionHead(1, content.servicesIntro || "Our services",
        layout === "menu" ? "Ask us about today's specials." : undefined)}
      {layout === "menu" || content.priceList ? (
        <ul className="mt-5 grid gap-x-10 gap-y-3.5 @lg:grid-cols-2">
          {serviceList.map((s, i) => (
            <li key={`${s.label}-${i}`} className="flex items-baseline gap-2.5 text-[15px] text-ink">
              <span className="font-display text-base font-medium">{s.label}</span>
              <span className="flex-1 border-b border-dotted" style={{ borderColor: mix(45) }} aria-hidden />
              {s.price && <span className="font-semibold tabular-nums" style={{ color: P }}>{s.price}</span>}
            </li>
          ))}
        </ul>
      ) : layout === "editorial" ? (
        <ol className="mt-2 divide-y" style={{ borderColor: mix(20) }}>
          {serviceList.map((s, i) => (
            <li key={`${s.label}-${i}`} className="group flex items-baseline gap-4 py-4 text-ink @lg:gap-6" style={{ borderColor: mix(18) }}>
              <span className="font-mono text-xs font-semibold" style={{ color: P }}>{String(i + 1).padStart(2, "0")}</span>
              <span className="flex-1 font-display text-lg font-medium @lg:text-xl">{s.label}</span>
              {s.price && <span className="text-sm font-semibold tabular-nums text-ink-soft">{s.price}</span>}
              <ArrowUpRight size={16} aria-hidden className="shrink-0 opacity-0 transition-opacity group-hover:opacity-60" style={{ color: P }} />
            </li>
          ))}
        </ol>
      ) : layout === "collection" ? (
        <ul className="mt-5 grid grid-cols-2 gap-3 @lg:grid-cols-4">
          {serviceList.map((s, i) => (
            <li key={`${s.label}-${i}`} className="overflow-hidden rounded-xl border bg-white" style={{ borderColor: mix(20) }}>
              <Art category={cat} palette={P} variant={i + 1} word={false} photo={samplePhotos} slug={template.slug} className="aspect-[4/3] w-full"
                photoSrc={galleryPhotos.length ? galleryPhotos[i % galleryPhotos.length] : undefined} photoAlt={name} />
              <div className="px-3.5 py-3">
                <p className="font-display text-[15px] leading-snug font-semibold text-ink">{s.label}</p>
                {s.price && <p className="mt-0.5 text-[13px] font-medium tabular-nums" style={{ color: P }}>{s.price}</p>}
              </div>
            </li>
          ))}
        </ul>
      ) : layout === "bold" ? (
        <ul className="mt-5 grid gap-3 @md:grid-cols-3">
          {serviceList.map((s, i) => (
            <li key={`${s.label}-${i}`} className={`rounded-xl px-5 py-5 ${i === 1 ? "text-white" : "bg-ink text-paper"}`}
              style={i === 1 ? { background: mix(88, "black") } : undefined}>
              <p className="font-mono text-[11px] font-semibold tracking-[0.18em] uppercase opacity-60">
                {String(i + 1).padStart(2, "0")} · Plan
              </p>
              <p className="mt-2 font-display text-lg leading-snug font-semibold">{s.label}</p>
              {s.price && <p className="mt-2 text-xl font-extrabold tracking-tight tabular-nums">{s.price}</p>}
            </li>
          ))}
        </ul>
      ) : layout === "grid" ? (
        <ul className="mt-5 grid gap-3 @md:grid-cols-2">
          {serviceList.map((s, i) => (
            <li key={`${s.label}-${i}`} className="flex items-start gap-4 rounded-xl border bg-white px-5 py-4" style={{ borderColor: mix(20) }}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg font-display text-base font-semibold"
                style={{ background: mix(14), color: P }}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[17px] leading-snug font-semibold text-ink">{s.label}</span>
                {s.price && <span className="mt-0.5 block text-sm font-medium tabular-nums" style={{ color: P }}>{s.price}</span>}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        /* classic: priced rows in a quiet panel */
        <ul className="mt-5 divide-y overflow-hidden rounded-xl border bg-white/80" style={{ borderColor: mix(20) }}>
          {serviceList.map((s, i) => (
            <li key={`${s.label}-${i}`} className="flex items-baseline justify-between gap-4 px-5 py-3.5" style={{ borderColor: mix(14) }}>
              <span className="flex items-baseline gap-3 text-[15px] font-medium text-ink">
                <span aria-hidden className="inline-block h-1.5 w-1.5 shrink-0 translate-y-[-2px] rounded-full" style={{ background: P }} />
                {s.label}
              </span>
              {s.price && <span className="font-semibold whitespace-nowrap tabular-nums" style={{ color: P }}>{s.price}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  const offerClaim = content.offers?.trim() ? offerWaLink(whatsapp || phone || "", name, content.offers) : "";
  const offersBlock = content.offers?.trim() ? (
    <section data-edit-section="Offers" aria-label={`Current offer at ${name}`}
      className="overflow-hidden rounded-2xl border" style={{ borderColor: mix(32), background: mix(10) }}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-5 @lg:px-7">
        <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white" style={{ background: P }}>
          <BadgePercent size={20} />
        </span>
        <div className="min-w-[200px] flex-1">
          <p className="font-mono text-[11px] font-semibold tracking-[0.2em] uppercase" style={{ color: P }}>Current offer</p>
          <p className="mt-1 font-display text-lg leading-snug font-semibold text-ink @lg:text-xl">{content.offers}</p>
        </div>
        {offerClaim ? (
          <a href={offerClaim} target="_blank" rel="noopener noreferrer"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-transform hover:-translate-y-px"
            style={{ background: P }}>
            <MessageCircle size={15} aria-hidden /> Claim on WhatsApp
          </a>
        ) : published && enquiryAction ? (
          <a href="#enquiry" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-sm" style={{ background: P }}>
            Claim this offer
          </a>
        ) : null}
      </div>
    </section>
  ) : null;

  /* Distinct section treatments per block type, so templates differ in
     structure, not only colour. Owner text is parsed line-by-line
     ("Label — detail"); a single paragraph still renders as prose, and
     empty blocks never reach here (hidden on published sites). */
  const blockLines = (text: string) =>
    text.split("\n").map((x) => x.trim()).filter(Boolean).map(parseService);
  const blockSection = (b: { title: string; text: string }, index: number) => {
    const anchor = { ...(!demo ? { id: b.title.toLowerCase().replace(/[^a-z]+/g, "-") } : {}), "data-edit-section": b.title };
    if (["Gallery", "Collections", "New arrivals"].includes(b.title)) {
      return (
        <section key={b.title} {...anchor} className="scroll-mt-6">
          {sectionHead(index, b.title, b.title === "Gallery" ? b.text : undefined)}
          {b.title !== "Gallery" && (
            <ul className="mt-4 grid gap-2.5 @md:grid-cols-3">
              {blockLines(b.text).map((l, i) => (
                <li key={`${l.label}-${i}`} className="rounded-xl border bg-white px-4 py-3.5" style={{ borderColor: mix(20) }}>
                  <p className="font-display text-[15px] font-semibold text-ink">{l.label}</p>
                  {l.price && <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{l.price}</p>}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5">
            <GalleryTiles category={cat} palette={P} photo={samplePhotos} photos={galleryPhotos} name={name} slug={template.slug} captions={galleryPhotos.length ? galleryPhotos.map(() => "") : serviceList.map((s) => s.label)} interactive={published} />
          </div>
        </section>
      );
    }
    if (["Memberships", "Packages", "Plans"].includes(b.title)) {
      return (
        <section key={b.title} {...anchor} className="focus-on-dark scroll-mt-6 overflow-hidden rounded-2xl text-white" style={{ background: dark }}>
          <div className="grid @lg:grid-cols-[1fr_1.4fr]">
            <div className="px-6 py-6 @lg:px-8 @lg:py-8">
              <p className="font-mono text-[11px] font-semibold tracking-[0.2em] text-white/70">
                {String(index).padStart(2, "0")}
              </p>
              <SectionHeadingTag aria-hidden={headingHidden} className="mt-1.5 font-display text-[clamp(1.4rem,3.6cqw,2rem)] leading-tight font-semibold">{b.title}</SectionHeadingTag>
            </div>
            <ul className="divide-y divide-white/15 px-6 pb-6 @lg:px-8 @lg:py-8">
              {blockLines(b.text).map((l, i) => (
                <li key={`${l.label}-${i}`} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-[15px] font-semibold">{l.label}</p>
                  {l.price && <p className="mt-0.5 text-sm leading-relaxed text-white/80">{l.price}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      );
    }
    if (b.title === "Timings & location") {
      const lines = b.text.split("\n").map((x) => x.trim()).filter(Boolean);
      // Hours lines carry a time or a day name; an address like
      // "Shop 12, MG Road" must stay in Find us, not become hours.
      const isHours = (l: string) => /\d\s*(?::\d{2})?\s*(?:am|pm)\b/i.test(l) || /\b(?:mon|tue|wed|thu|fri|sat|sun)(?:day)?\b/i.test(l) || /\bclosed\b/i.test(l);
      return (
        <section key={b.title} {...anchor} className="scroll-mt-6">
          {sectionHead(index, b.title)}
          <div className="mt-5 grid gap-3 @md:grid-cols-2">
            <div className="rounded-xl border bg-white px-5 py-4" style={{ borderColor: mix(20) }}>
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                <Clock size={15} aria-hidden style={{ color: P }} /> Opening hours
                {published && <OpenNowBadge lines={lines} palette={P} />}
              </p>
              <ul className="mt-2.5 space-y-1.5 text-[15px] text-ink-soft">
                {lines.filter(isHours).map((l, i) => <li key={`${l}-${i}`}>{l}</li>)}
              </ul>
            </div>
            <div className="rounded-xl px-5 py-4" style={{ background: mix(12) }}>
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                <MapPin size={15} aria-hidden style={{ color: P }} /> Find us
              </p>
              <p className="mt-2.5 text-[15px] leading-relaxed text-ink-soft">
                {lines.filter((l) => !isHours(l)).join(" ") || `${cat}${city ? ` in ${city}` : ""} — message us for directions.`}
              </p>
              {published ? (
                <p className="mt-4 flex flex-wrap gap-2.5">
                  <a href={directions} target="_blank" rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-transform hover:-translate-y-px"
                    style={{ background: P }}>
                    <Navigation size={15} aria-hidden /> Get directions
                  </a>
                  {phone && (
                    <a href={`tel:${phone.replace(/[^+0-9]/g, "")}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-white px-5 py-2.5 text-sm font-semibold text-ink">
                      <Phone size={15} aria-hidden /> Call
                    </a>
                  )}
                </p>
              ) : ctaRow()}
            </div>
          </div>
          {published && (
            <div className="mt-3 overflow-hidden rounded-xl border" style={{ borderColor: mix(20) }}>
              <iframe title={`Map — ${name}${city ? `, ${city}` : ""}`} loading="lazy"
                src={mapsEmbedSrc(name, lines.filter((l) => !isHours(l)).join(" "), city ?? "")}
                className="h-64 w-full border-0 @lg:h-72" referrerPolicy="no-referrer-when-downgrade" />
            </div>
          )}
        </section>
      );
    }
    if (b.title === "Service area") {
      const areas = b.text.split(/[\n,]/).map((x) => x.trim()).filter(Boolean);
      return (
        <section key={b.title} {...anchor} className="scroll-mt-6">
          {sectionHead(index, b.title, "Areas we cover for home visits.")}
          <ul className="mt-5 flex flex-wrap gap-2">
            {areas.map((a, i) => (
              <li key={`${a}-${i}`} className="inline-flex items-center gap-1.5 rounded-full border bg-white px-3.5 py-2 text-sm font-medium text-ink" style={{ borderColor: mix(26) }}>
                <MapPin size={13} aria-hidden style={{ color: P }} /> {a}
              </li>
            ))}
          </ul>
        </section>
      );
    }
    if (["Batches", "Courses", "Treatments", "Menu highlights"].includes(b.title)) {
      /* Timetable / catalogue rows: label left, detail right. */
      return (
        <section key={b.title} {...anchor} className="scroll-mt-6">
          {sectionHead(index, b.title)}
          <ul className="mt-2 divide-y" style={{ borderColor: mix(18) }}>
            {blockLines(b.text).map((l, i) => (
              <li key={`${l.label}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3.5" style={{ borderColor: mix(16) }}>
                <span className="font-display text-[17px] font-semibold text-ink">{l.label}</span>
                {l.price && <span className="text-sm text-ink-soft">{l.price}</span>}
              </li>
            ))}
          </ul>
        </section>
      );
    }
    if (["Bridal", "Trial class", "Free trial"].includes(b.title)) {
      /* One clear invitation with the booking buttons beside it. */
      return (
        <section key={b.title} {...anchor} className="scroll-mt-6 rounded-2xl border px-6 py-6 @lg:px-8" style={{ borderColor: mix(30), background: mix(9) }}>
          <p className="font-mono text-[11px] font-semibold tracking-[0.2em]" style={{ color: P }}>
            {String(index).padStart(2, "0")}
          </p>
          <SectionHeadingTag aria-hidden={headingHidden} className="mt-1.5 font-display text-[clamp(1.4rem,3.6cqw,2rem)] leading-tight font-semibold text-ink">{b.title}</SectionHeadingTag>
          <div className="mt-3 grid items-start gap-2 @lg:grid-cols-[1.4fr_1fr]">
            <p className="max-w-2xl text-[15px] leading-relaxed whitespace-pre-wrap text-ink-soft">{b.text}</p>
            <div className="[&>div]:mt-0 @lg:justify-self-end">{ctaRow()}</div>
          </div>
        </section>
      );
    }
    /* Meet your doctor / Trainers / anything else: portrait + prose. */
    return (
      <section key={b.title} {...anchor} className="scroll-mt-6">
        {sectionHead(index, b.title)}
        <div className="mt-4 grid gap-4 @lg:grid-cols-[1fr_2fr]">
          <Art category={cat} palette={P} variant={index} word={false} photo={samplePhotos} slug={template.slug} className="aspect-[4/3] w-full rounded-xl"
            photoSrc={galleryPhotos.length > 2 ? galleryPhotos[(index - 2 + galleryPhotos.length) % galleryPhotos.length] : undefined} photoAlt={name} />
          <ul className="space-y-3">
            {blockLines(b.text).map((l, i) => (
              <li key={`${l.label}-${i}`} className="max-w-2xl text-[15px] leading-relaxed text-ink-soft">
                <strong className="font-semibold text-ink">{l.label}</strong>
                {l.price ? ` — ${l.price}` : ""}
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  };

  const hasHowTo = Boolean(wa || phone || demo);
  const faqBlock = content.faq?.length ? (
    <section>
      {sectionHead(2 + blocks.length + (hasHowTo ? 1 : 0) + (published && enquiryAction ? 1 : 0), "Common questions")}
      <div className="mt-3 divide-y" style={{ borderColor: mix(18) }}>
        {content.faq.map((f, i) => (
          <details key={`${f.q}-${i}`} className="group py-1" style={{ borderColor: mix(16) }}>
            <summary className="flex min-h-11 items-center justify-between gap-4 py-3 text-[15px] font-semibold text-ink">
              {f.q}
              <Plus size={16} aria-hidden className="shrink-0 transition-transform group-open:rotate-45" style={{ color: P }} />
            </summary>
            <p className="max-w-2xl pb-3.5 text-sm leading-relaxed text-ink-soft">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  ) : null;

  const artBand = !hasGalleryBlock && (serviceList.length > 0 || galleryPhotos.length > 0) ? (
    <GalleryTiles category={cat} palette={P} photo={samplePhotos} photos={galleryPhotos} name={name} slug={template.slug} captions={galleryPhotos.length ? galleryPhotos.map(() => "") : serviceList.map((s) => s.label)} interactive={published} />
  ) : null;

  const verb = cat === "Restaurant & Café" ? "book a table"
    : cat === "Boutique & Fashion" ? "order"
    : cat === "Coaching & Classes" ? "join a batch"
    : cat === "Home & Local Services" ? "book a visit" : "book";
  const howTo = hasHowTo ? (
    <section aria-label={`How to ${verb} with ${name}`}>
      {sectionHead(2 + blocks.length, `How to ${verb}`)}
      <ol className="mt-5 grid gap-3 @md:grid-cols-3">
        {[
          ["Message or call", wa || demo || enquiryDemo ? "Tap the WhatsApp button and tell us what you need." : "Call us and tell us what you need."],
          ["We confirm", "We reply with the time, price and anything to bring — before you commit."],
          ["Visit us", city ? `Come to ${name} in ${city} at the confirmed time.` : `Come to ${name} at the confirmed time.`],
        ].map(([title, text], i) => (
          <li key={title} className="rounded-xl border bg-white px-5 py-4" style={{ borderColor: mix(20) }}>
            <p aria-hidden className="font-display text-2xl font-semibold italic" style={{ color: P }}>{i + 1}</p>
            <p className="mt-1.5 text-[15px] font-semibold text-ink">{title}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  ) : null;

  const emptyHint = (title: string, text: string) => (
    <section data-edit-section={title} className="rounded-2xl border border-dashed px-5 py-5" style={{ borderColor: mix(38) }}>
      <p className="text-sm font-semibold text-ink">{title} — not added yet</p>
      <p className="mt-1 text-sm leading-relaxed text-ink-soft">{text} This hint shows only in the builder; visitors never see it.</p>
    </section>
  );
  const enquiryBlock = published && enquiryAction && subdomain ? (
    <section id="enquiry" className="scroll-mt-6" aria-label={`Send an enquiry to ${name}`}>
      {sectionHead(2 + blocks.length + (hasHowTo ? 1 : 0), "Send an enquiry",
        enquiryDemo ? "Demo form — submitting shows the visitor experience; no lead is created and nobody is contacted." : "Tell us what you need — we reply on your phone or WhatsApp.")}
      <div className="mt-5">
        <EnquiryForm action={enquiryAction} subdomain={subdomain} businessName={name}
          services={serviceList.map((sv) => sv.label)} palette={P}
          sent={enquiryState?.sent} error={enquiryState?.error} />
      </div>
    </section>
  ) : null;
  const body = (
    <div className="space-y-10 px-5 py-9 @lg:px-10 @lg:py-12">
      {editorEmptyHints && serviceList.length === 0 &&
        emptyHint("Services", "Add your services, one per line, under Business details.")}
      {servicesBlock}
      {offersBlock}
      {blocks.map((b, i) => blockSection(b, i + 2))}
      {artBand}
      {howTo}
      {enquiryBlock}
      {faqBlock}
    </div>
  );

  return (
    <div className="@container overflow-hidden rounded-2xl border shadow-[0_1px_2px_rgba(15,23,42,.06),0_18px_40px_-18px_rgba(15,23,42,.28)]"
      style={{ background: surfaceOf(template), borderColor: mix(24) }}>
      {/* site nav */}
      <div className={`flex items-center justify-between gap-4 border-b px-5 py-3.5 @lg:px-10 ${layout === "bold" ? "focus-on-dark border-white/10 bg-ink text-paper" : "bg-white/70"}`}
        style={layout === "bold" ? undefined : { borderColor: mix(18) }}>
        <p className="flex min-w-0 items-center gap-2.5">
          <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-display text-[15px] font-semibold text-white"
            style={{ background: P }}>
            {name.trim().charAt(0).toUpperCase()}
          </span>
          <span className={`truncate font-display text-[17px] font-semibold tracking-tight ${layout === "bold" ? "text-paper" : "text-ink"}`}>{name}</span>
        </p>
        <nav aria-label={`${name} sections`} className="hidden items-center gap-5 @md:flex">
          {navItems.map((item) => navLink(item, layout === "bold" ? "light" : "dark"))}
        </nav>
        {wa ? (
          <a href={waHref} target="_blank" rel="noopener noreferrer"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-[13px] font-semibold text-white"
            style={{ background: P }}>
            <MessageCircle size={13} aria-hidden /><span className="@md:hidden">WhatsApp</span><span className="hidden @md:inline">{content.cta || "Book on WhatsApp"}</span>
          </a>
        ) : demo || enquiryDemo ? (
          <span role="button" aria-disabled="true" aria-label={`${content.cta || "Book on WhatsApp"} (switched off on this demo website)`}
            className="inline-flex min-h-11 shrink-0 cursor-not-allowed items-center gap-1.5 rounded-full px-4 py-2.5 text-[13px] font-semibold text-white opacity-60 saturate-50" style={{ background: P }}>
            <MessageCircle size={13} aria-hidden /><span className="@md:hidden">WhatsApp</span><span className="hidden @md:inline">{content.cta || "Book on WhatsApp"}</span>
          </span>
        ) : phone ? (
          <a href={`tel:${phone.replace(/[^+0-9]/g, "")}`} className="shrink-0 text-[13px] font-semibold" style={{ color: P }}>{phone}</a>
        ) : null}
      </div>

      {/* hero, one composition per layout */}
      {layout === "editorial" ? (
        <div className="px-5 pt-10 @lg:px-10 @lg:pt-14">
          <div className="grid items-stretch gap-8 @lg:grid-cols-[7fr_5fr] @lg:gap-8">
            <div className="flex flex-col justify-center py-2">
              {heroCopy()}
              <p className="mt-8 flex flex-wrap gap-x-6 gap-y-1 border-t pt-4 text-[13px] font-medium text-ink-soft" style={{ borderColor: mix(22) }}>
                <span>{cat}</span>
                {city && <span>{city}</span>}
                {phone && <span>{phone}</span>}
              </p>
            </div>
            <div className="relative order-first @lg:order-none">
              <Art category={cat} palette={P} photo={heroSample} photoSrc={heroPhoto} slug={template.slug} photoAlt={name} word={false} className="aspect-[4/3] w-full rounded-t-[999px] rounded-b-2xl @lg:aspect-auto @lg:h-full @lg:min-h-[420px]" />
              <p className="absolute right-4 bottom-4 max-w-[calc(100%-2rem)] truncate rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-ink shadow-sm">
                {name}{city ? ` · ${city}` : ""}
              </p>
            </div>
          </div>
        </div>
      ) : layout === "collection" ? (
        <div className="px-5 pt-10 @lg:px-10 @lg:pt-14">
          <div className="grid items-end gap-6 @lg:grid-cols-[7fr_5fr]">
            {heroCopy()}
            <Art category={cat} palette={P} photo={heroSample} photoSrc={heroPhoto} slug={template.slug} photoAlt={name} variant={2} className="aspect-[4/3] w-full rounded-2xl" />
          </div>
        </div>
      ) : layout === "menu" ? (
        <div className="px-5 pt-10 text-center @lg:px-10 @lg:pt-14">
          <div data-edit-section="Hero" className="mx-auto max-w-2xl">
            <p className="flex items-center justify-center gap-3 font-mono text-[11px] font-semibold tracking-[0.22em] uppercase" style={{ color: P }}>
              <span aria-hidden className="h-px w-10" style={{ background: mix(45) }} />
              {cat}{city ? ` · ${city}` : ""}
              <span aria-hidden className="h-px w-10" style={{ background: mix(45) }} />
            </p>
            <HeroHeading aria-hidden={headingHidden} className={`mt-4 ${headlineCls} text-ink`}>{content.headline || name}</HeroHeading>
            {content.about && <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-ink-soft @lg:text-base">{content.about}</p>}
            <div className="flex justify-center [&>div]:justify-center">{ctaRow()}</div>
          </div>
          <Art category={cat} palette={P} photo={heroSample} photoSrc={heroPhoto} slug={template.slug} photoAlt={name} className="mt-9 aspect-[21/8] w-full rounded-2xl @lg:aspect-[21/6]" />
        </div>
      ) : layout === "bold" ? (
        <div className="focus-on-dark relative overflow-hidden bg-ink px-5 py-12 text-paper @lg:px-10 @lg:py-10">
          {heroPhoto || (heroSample && SAMPLE_PHOTO[cat]) ? (
            <div className="absolute inset-y-0 right-0 hidden w-[38%] @lg:block">
              {heroPhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={heroPhoto} alt={name} className="absolute inset-0 h-full w-full object-cover opacity-70" style={{ objectPosition: PHOTO_POSITION[1] }} />
              ) : (
                <Image unoptimized src={SAMPLE_PHOTO[cat]} alt="" fill sizes="480px" className="object-cover opacity-70" style={{ objectPosition: PHOTO_POSITION[1] }} />
              )}
              <span className="absolute inset-0 bg-gradient-to-r from-ink via-ink/35 to-transparent" />
            </div>
          ) : (
            <div aria-hidden className="absolute inset-y-0 right-0 hidden w-[38%] @lg:block"
              style={{ backgroundImage: `repeating-linear-gradient(-48deg, transparent 0 34px, ${mix(42, "black")} 34px 36px)` }} />
          )}
          <div aria-hidden className="absolute -right-10 -bottom-16 hidden font-sans text-[11rem] leading-none font-extrabold tracking-tighter text-white/[0.06] uppercase select-none @lg:block">
            {name.trim().split(/\s+/)[0]}
          </div>
          <div className="relative max-w-2xl">
            {heroCopy("light")}
            <p className="mt-9 flex flex-wrap gap-x-6 gap-y-1 border-t border-white/15 pt-4 font-mono text-[11px] font-semibold tracking-[0.18em] text-paper/60 uppercase">
              <span>{cat}</span>
              {city && <span>{city}</span>}
              {phone && <span>{phone}</span>}
            </p>
          </div>
        </div>
      ) : layout === "grid" ? (
        <div className="px-5 pt-10 @lg:px-10 @lg:pt-14">
          <div className="grid items-stretch gap-8 @lg:grid-cols-2 @lg:gap-8">
            <div className="flex flex-col justify-center">{heroCopy()}</div>
            <div className="order-first grid grid-cols-2 gap-3 @lg:order-none">
              <Art category={cat} palette={P} photo={heroSample} photoSrc={heroPhoto} slug={template.slug} photoAlt={name} variant={0} className="aspect-[4/5] w-full rounded-2xl" />
              <div className="flex flex-col gap-3 pt-8">
                <Art category={cat} palette={P} variant={1} word={false} photo={samplePhotos} slug={template.slug} className="aspect-square w-full rounded-2xl"
                  photoSrc={galleryPhotos[0]} photoAlt={name} />
                <div className="flex flex-1 flex-col justify-center rounded-2xl px-5 py-4 text-white" style={{ background: dark }}>
                  <p className="font-display text-lg leading-snug font-semibold">{cat}{city ? ` in ${city}` : ""}</p>
                  {phone && <p className="mt-1 text-sm text-white/80">{phone}</p>}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* classic */
        <div className="px-5 pt-10 @lg:px-10 @lg:pt-14">
          <div className="grid items-stretch gap-8 @lg:grid-cols-[6fr_5fr] @lg:gap-8">
            <div className="flex flex-col justify-center py-2">{heroCopy()}</div>
            <div className="relative order-first @lg:order-none">
              <Art category={cat} palette={P} photo={heroSample} photoSrc={heroPhoto} slug={template.slug} photoAlt={name} word={false} className="aspect-[4/3] w-full rounded-2xl @lg:aspect-auto @lg:h-full @lg:min-h-[380px]" />
              <p className="absolute bottom-4 left-4 max-w-[calc(100%-2rem)] truncate rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-ink shadow-sm">
                {cat}{city ? ` · ${city}` : ""}
              </p>
            </div>
          </div>
        </div>
      )}

      <div {...(!demo ? { id: "about" } : {})} className="scroll-mt-6">{body}</div>

      {/* site footer */}
      <footer {...(!demo ? { id: "contact" } : {})} className="focus-on-dark scroll-mt-6 px-5 pt-10 pb-24 text-white @lg:px-10 @lg:pb-10" style={{ background: dark }}>
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="font-display text-2xl font-semibold tracking-tight">{name}</p>
            <p className="mt-1.5 text-sm text-white/70">{cat}{city ? ` · ${city}` : ""}</p>
            {phone && (
              <a href={`tel:${phone.replace(/[^+0-9]/g, "")}`}
                className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-white underline-offset-4 hover:underline">
                <Phone size={14} aria-hidden /> {phone}
              </a>
            )}
          </div>
          <nav aria-label={`${name} footer`} className="flex flex-col">
            {navItems.map((item) => navLink(item, "light"))}
          </nav>
          {(wa || demo || enquiryDemo) && (
            <div>
              <p className="text-sm leading-relaxed text-white/70">Questions, bookings and<br className="hidden @lg:block" /> orders — message us.</p>
              <div className="[&>div]:mt-3">{ctaRow("light")}</div>
            </div>
          )}
        </div>
        <p className="mt-8 flex flex-wrap justify-between gap-2 border-t border-white/15 pt-4 text-xs text-white/55">
          <span>© {new Date().getFullYear()} {name}</span>
          <span>{cat}{city ? ` · ${city}` : ""}</span>
        </p>
      </footer>

      {demo && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-line bg-white/70 px-5 py-3 text-xs text-ink-soft @lg:px-10">
          <span>Your business name, services and details replace this text.</span>
        </p>
      )}
      {published && content.demoLabel && (
        <p className="border-t border-line bg-white/70 px-5 py-3 text-xs text-ink-soft @lg:px-10">{content.demoLabel}</p>
      )}
      {published && (
        <>
          {/* Spacer so the sticky bar never covers footer content. */}
          <div aria-hidden className="h-[68px] @lg:hidden" />
          <StickyVisitBar phone={phone} waHref={waHref || undefined} directionsHref={directions} palette={P} showEnquire={Boolean(enquiryAction && subdomain)} />
        </>
      )}
    </div>
  );
}


/* ---------- compact thumbnail preview ----------
   For library/home/builder strips: nav, one photo, headline, three
   priced rows, CTA. Keeps listing HTML small; the full SitePreview
   renders only on expand/detail. One "Sample photo" chip. */
export function SitePreviewThumb({ template, name, category, services, content, priority = false }: {
  template: TemplateLike; name: string; category?: string; services?: string; content: SiteContent; priority?: boolean;
}) {
  const layout = template.layout ?? "classic";
  const P = paletteOf(template);
  const cat = category || template.category;
  const mix = (pct: number, base = "white") => `color-mix(in srgb, ${P} ${pct}%, ${base})`;
  const rows = (services || "").split("\n").map((x) => x.trim()).filter(Boolean).map(parseService).slice(0, 3);
  const dark = layout === "bold";
  const thumbAlt = `${template.name} template preview — sample ${cat} website photo for ${name}`;
  return (
    <div className="overflow-hidden rounded-xl border" style={{ background: dark ? "#111827" : surfaceOf(template), borderColor: mix(24) }}>
      <div className={`flex items-center justify-between gap-3 border-b px-4 py-2.5 ${dark ? "border-white/10" : "bg-white/70"}`} style={dark ? undefined : { borderColor: mix(18) }}>
        <p className="flex min-w-0 items-center gap-2">
          <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-display text-xs font-semibold text-white" style={{ background: P }}>
            {name.trim().charAt(0).toUpperCase()}
          </span>
          <span className={`truncate font-display text-sm font-semibold tracking-tight ${dark ? "text-paper" : "text-ink"}`}>{name}</span>
        </p>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-white" style={{ background: P }}>
          <MessageCircle size={11} aria-hidden /> WhatsApp
        </span>
      </div>
      {/* One composition per layout, matching the full preview, so the
          library never reads as one design recoloured. */}
      {layout === "editorial" ? (
        <div className="grid grid-cols-[1.15fr_1fr] items-stretch gap-3 px-4 pt-4">
          <div className="flex flex-col justify-center py-1">
            <p className="font-mono text-[11px] font-semibold tracking-[0.18em] uppercase" style={{ color: P }}>{cat} · Jaipur</p>
            <p className="mt-1.5 line-clamp-3 font-display text-lg leading-snug font-semibold text-ink">{content.headline || name}</p>
            <p className="mt-2 border-t pt-2 text-[11px] font-medium text-ink-soft" style={{ borderColor: mix(22) }}>By appointment · WhatsApp</p>
          </div>
          <Art category={cat} palette={P} photo slug={template.slug} variant={0} word={false} priority={priority} sampleAlt={thumbAlt} className="aspect-[3/4] w-full rounded-t-[999px] rounded-b-xl" />
        </div>
      ) : layout === "collection" ? (
        <div className="px-4 pt-4">
          <p className="font-mono text-[11px] font-semibold tracking-[0.18em] uppercase" style={{ color: P }}>{cat} · Jaipur</p>
          <p className="mt-1.5 line-clamp-2 font-display text-lg leading-snug font-semibold text-ink">{content.headline || name}</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[0, 1, 2].map((v) => (
              <Art key={v} category={cat} palette={P} photo slug={template.slug} variant={v} word={false} priority={priority && v === 0} sampleAlt={v === 0 ? thumbAlt : undefined} className="aspect-[3/4] w-full rounded-lg" />
            ))}
          </div>
        </div>
      ) : layout === "grid" ? (
        <div className="px-4 pt-4">
          <p className="font-mono text-[11px] font-semibold tracking-[0.18em] uppercase" style={{ color: P }}>{cat} · Jaipur</p>
          <p className="mt-1.5 line-clamp-2 font-display text-lg leading-snug font-semibold text-ink">{content.headline || name}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Art category={cat} palette={P} photo slug={template.slug} variant={0} word={false} priority={priority} sampleAlt={thumbAlt} className="aspect-[4/3] w-full rounded-lg" />
            <div className="flex flex-col justify-center rounded-lg px-3 py-2 text-white" style={{ background: mix(84, "black") }}>
              <p className="font-display text-[13px] leading-snug font-semibold">{cat} in Jaipur</p>
              <p className="mt-0.5 text-[11px] text-white/80">Message us to start</p>
            </div>
          </div>
        </div>
      ) : layout === "menu" ? (
        <div className="px-4 pt-4 text-center">
          <p className="font-mono text-[11px] font-semibold tracking-[0.18em] uppercase" style={{ color: P }}>— {cat} · Jaipur —</p>
          <p className="mt-1.5 line-clamp-2 font-display text-lg leading-snug font-semibold text-ink">{content.headline || name}</p>
          <div className="relative mt-3">
            <Art category={cat} palette={P} photo slug={template.slug} variant={0} word={false} priority={priority} sampleAlt={thumbAlt} className="aspect-[21/8] w-full rounded-lg" />
          </div>
        </div>
      ) : dark ? (
        <div className="px-4 pt-4">
          <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-white/70 uppercase">{cat} · Jaipur</p>
          <p className="mt-1.5 line-clamp-2 font-sans text-xl leading-none font-extrabold tracking-tight text-paper uppercase">{content.headline || name}</p>
          <div className="relative mt-3">
            <Art category={cat} palette={P} photo slug={template.slug} variant={0} word={false} priority={priority} sampleAlt={thumbAlt} className="aspect-[21/8] w-full rounded-lg" />
          </div>
        </div>
      ) : (
        <>
          <div className="px-4 pt-4">
            <p className="font-mono text-[11px] font-semibold tracking-[0.18em] uppercase" style={{ color: P }}>{cat} · Jaipur</p>
            <p className="mt-1.5 line-clamp-2 font-display text-lg leading-snug font-semibold text-ink">{content.headline || name}</p>
          </div>
          <div className="relative mt-3 px-4">
            <Art category={cat} palette={P} photo slug={template.slug} variant={0} word={false} priority={priority} sampleAlt={thumbAlt} className="aspect-[16/9] w-full rounded-lg" />
          </div>
        </>
      )}
      {rows.length > 0 && (layout === "collection" || layout === "grid" ? (
        <ul className="grid grid-cols-3 gap-2 px-4 py-3">
          {rows.map((r, i) => (
            <li key={`${r.label}-${i}`} className="rounded-lg border bg-white px-2.5 py-2" style={{ borderColor: mix(18) }}>
              <span className="block truncate text-[12px] font-semibold text-ink">{r.label}</span>
              {r.price && <span className="mt-0.5 block truncate text-[11px] font-medium tabular-nums" style={{ color: P }}>{r.price}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <ul className={`divide-y px-4 py-1 ${dark ? "divide-white/10" : ""}`} style={dark ? undefined : { borderColor: mix(14) }}>
          {rows.map((r, i) => (
            <li key={`${r.label}-${i}`} className={`flex items-baseline gap-2 py-2 text-[13px] ${dark ? "text-paper" : "text-ink"}`} style={dark ? undefined : { borderColor: mix(12) }}>
              {layout === "editorial" && <span className="font-mono text-[11px] font-semibold" style={{ color: P }}>{String(i + 1).padStart(2, "0")}</span>}
              <span className="truncate font-medium">{r.label}</span>
              {layout === "menu" && <span aria-hidden className="flex-1 border-b border-dotted" style={{ borderColor: mix(45) }} />}
              {r.price && <span className={`shrink-0 font-semibold tabular-nums ${layout === "menu" ? "" : "ml-auto"}`} style={{ color: dark ? "#fff" : P }}>{r.price}</span>}
            </li>
          ))}
        </ul>
      ))}
      <p className={`px-4 py-2 text-[11px] ${dark ? "text-paper/60" : "text-ink-soft"}`}>Your details replace this text.</p>
    </div>
  );
}

const SAMPLE_SERVICES: Record<string, string> = {
  "Salon & Spa": "Haircut — ₹499\nHair colour — ₹1,999\nFacial & clean-up — ₹999\nBridal makeup — ₹7,999",
  "Restaurant & Café": "Masala dosa — ₹149\nFilter coffee — ₹60\nFamily thali — ₹299\nPaneer butter masala — ₹249",
  "Clinic & Dental": "General consultation — ₹500\nDental cleaning — ₹999\nHealth check-up — ₹1,499\nRoot canal treatment — ₹4,999",
  "Coaching & Classes": "Class 10 Maths — ₹1,500/month\nClass 12 Physics — ₹1,800/month\nSpoken English — ₹1,200/month\nClass 9 Science — ₹1,500/month",
  "Boutique & Fashion": "Everyday kurtis — ₹899 onwards\nFestive collection — ₹2,499 onwards\nCustom stitching — ₹799 onwards\nSarees — ₹1,999 onwards",
  "Gym & Fitness": "Monthly plan — ₹999/month\nQuarterly plan — ₹2,499\nPersonal training — ₹6,000/month",
  "Home & Local Services": "Home cleaning — ₹999 onwards\nPlumbing visit — ₹399\nAppliance repair — ₹499 onwards\nPainting — ₹18/sq ft",
};
/* Per-template sample depth: the two salon templates (and every other
   template) preview as different businesses with their own services,
   offers, FAQs and section text — never the same sample twice.
   Sample only: nothing here is copied into a customer's site. */
type TemplateDemo = {
  name: string; headline: string; about: string; services: string;
  servicesIntro: string; offers: string; cta: string;
  faq: { q: string; a: string }[];
  /** Sample text for this template's claimed sections only — distinct
      per template, never shared, never copied to a customer site. */
  blocks: Record<string, string>;
};
const TEMPLATE_DEMO: Record<string, TemplateDemo> = {
  "salon-classic": {
    name: "Glow Studio Salon",
    headline: "Hair, skin and bridal care — walk in or book ahead",
    about: "A neighbourhood salon for haircuts, colour and facials. Book on WhatsApp and we keep your chair ready; walk-ins are welcome when a chair is free.",
    services: "Haircut & styling — ₹499\nGlobal hair colour — ₹1,999\nFacial & clean-up — ₹999\nHair spa — ₹1,299\nBridal makeup — ₹7,999",
    servicesIntro: "Services & prices",
    offers: "First visit: 20% off a hair spa, Monday to Thursday.",
    cta: "Book on WhatsApp",
    faq: [
      { q: "Do I need an appointment?", a: "Walk-ins are welcome, but booking on WhatsApp means your time is kept ready before you arrive." },
      { q: "Which products do you use?", a: "Message us and we will tell you the brands we use for colour and facials before you book." },
      { q: "How early should I book bridal makeup?", a: "In wedding season, four to six weeks ahead is safest. A trial session is included in the bridal package." },
      { q: "Where are you located?", a: "We are in Jaipur — message us on WhatsApp for the exact location and today's timings." },
    ],
    blocks: {
      "Bridal": "Bridal makeup & hair — trial session first, then the full look on the day.\nFamily & party makeup — for mothers, sisters and guests, booked together.\nSangeet & reception looks — lighter makeup with hair styling.\nTell us your date on WhatsApp and we confirm availability before you pay anything.",
      "Gallery": "Haircuts, colour and bridal work from our chairs — photos you upload appear here, so customers see your real work.",
      "Timings & location": "Mon–Sat · 10 am – 8 pm\nSunday · 11 am – 6 pm\nJaipur — message us on WhatsApp for the exact location and parking nearby.",
    },
  },
  "salon-signature": {
    name: "Atelier Nine Salon & Spa",
    headline: "Considered hair, skin and spa rituals",
    about: "An appointment-led salon and spa for clients who plan their care. Memberships keep your monthly rituals on schedule; packages pair treatments that work together.",
    services: "Signature haircut — ₹899\nBalayage & gloss — ₹4,499\nHydra facial — ₹2,999\nKeratin treatment — ₹5,999\nSpa ritual, 90 minutes — ₹2,499",
    servicesIntro: "The service menu",
    offers: "Members: a complimentary head massage with every facial this month.",
    cta: "Reserve on WhatsApp",
    faq: [
      { q: "How does membership work?", a: "One monthly payment covers your regular treatments. Unused visits roll over once — details are confirmed before you join." },
      { q: "Can I gift a package?", a: "Yes — message us on WhatsApp and we will prepare a gift package in the recipient's name." },
      { q: "Do you take walk-ins?", a: "We are appointment-led so your stylist is never rushed. Same-day slots open up — ask on WhatsApp." },
      { q: "Where are you located?", a: "We are in Jaipur — message us for directions, parking and today's availability." },
    ],
    blocks: {
      "Memberships": "Glow Monthly — one facial and one hair spa every month, for regulars.\nSignature Ritual — a monthly spa ritual with priority weekend slots.\nFamily plan — shared visits for two, billed once a month.\nYour plans and prices replace this text.",
      "Packages": "Bridal party — hair and makeup for the bride plus two guests.\nMonthly care — haircut, clean-up and head massage in one visit.\nPre-event week — facial, hair spa and styling across two sittings.\nPackage details and prices are yours to set.",
      "Bridal": "The bridal ritual — consultation, trial, then hair, makeup and draping on the day.\nGuest styling — hair and makeup for family, in the same sitting.\nBook your date early in wedding season; a trial is part of every bridal booking.",
      "Gallery": "Editorial hair, colour and spa work — your uploaded photos appear here in place of these.",
      "Timings & location": "Tue–Sun · 10 am – 9 pm\nMonday · closed\nJaipur — appointments on WhatsApp; message us for directions and parking.",
    },
  },
  "restaurant-table": {
    name: "Annapurna Café",
    headline: "Fresh dosas, thalis and filter coffee, all day",
    about: "A family café serving South Indian favourites from breakfast to dinner. Message us on WhatsApp to book a table for four or more.",
    services: "Masala dosa — ₹149\nIdli sambar (4 pc) — ₹99\nFamily thali — ₹299\nPaneer butter masala — ₹249\nFilter coffee — ₹60",
    servicesIntro: "Menu highlights & prices",
    offers: "Family thali for four at ₹999, every weekday lunch.",
    cta: "Book a table",
    faq: [
      { q: "Do you take table bookings?", a: "Yes — WhatsApp us the day, time and number of guests, and we confirm within the hour." },
      { q: "Is Jain / no-onion-garlic food available?", a: "Yes, most dishes can be made Jain style. Tell us when you order." },
      { q: "Do you deliver?", a: "We deliver within the neighbourhood on orders above ₹299. Message us your order on WhatsApp." },
      { q: "What are your timings?", a: "Open every day from breakfast to dinner — exact hours are in the timings section above." },
    ],
    blocks: {
      "Menu highlights": "Masala dosa — crisp, with coconut chutney and sambar.\nFamily thali — rice, dal, two sabzi, roti and sweet.\nFilter coffee — strong and frothy, all day.\nWeekend special — ask us on WhatsApp what is cooking.",
      "Packages": "Family pack — thalis for four, packed for takeaway.\nParty order — dosas, idli and coffee for office or home gatherings, ordered a day ahead.\nMonthly tiffin — weekday lunch for nearby offices, menu shared on WhatsApp.\nPack sizes and prices are yours to set.",
      "Gallery": "Fresh off the tawa and the thali counter — your uploaded food photos appear here.",
      "Timings & location": "Every day · 8 am – 10 pm\nKitchen last order · 9:30 pm\nJaipur — message us on WhatsApp for the exact location and table booking.",
    },
  },
  "clinic-care": {
    name: "SmileCare Dental",
    headline: "Gentle dental care, explained before we begin",
    about: "Cleaning, fillings, root canal and check-ups with the price stated before treatment starts. Call or message us for an appointment that suits your day.",
    services: "Consultation & X-ray — ₹500\nCleaning & polishing — ₹999\nTooth-coloured filling — ₹1,499\nRoot canal treatment — ₹4,999\nHealth check-up — ₹1,499",
    servicesIntro: "Treatments & prices",
    offers: "Check-up and cleaning together at ₹1,299 this month.",
    cta: "Book an appointment",
    faq: [
      { q: "Will I know the cost before treatment?", a: "Yes. After the check-up we explain the options and the exact price before anything begins." },
      { q: "Is root canal painful?", a: "It is done under local anaesthesia, so you should feel pressure, not pain. We explain each step as we go." },
      { q: "Do you see children?", a: "Yes — children's check-ups and fluoride treatment are available. Message us for a slot." },
      { q: "How do I book?", a: "Call or WhatsApp us with your preferred day; we confirm the appointment and send directions." },
    ],
    blocks: {
      "Treatments": "Cleaning & polishing — tartar and stains removed, gums checked.\nFillings — tooth-coloured, matched to your tooth.\nRoot canal — explained step by step, price stated before we start.\nBraces & aligners — assessment first, plan in writing.",
      "Packages": "Check-up & cleaning — consultation, X-ray if needed, and polishing in one visit.\nFamily check-up — parents and children seen in the same appointment block.\nPackage inclusions and prices are yours to state — nothing is promised here for you.",
      "Meet your doctor": "Your doctor — name, qualifications and registration details you provide appear here.\nApproach — options and prices explained before treatment, in plain language.\nPatients meet a person, not a logo: write this section from your own details.",
      "Timings & location": "Mon–Sat · 10 am – 2 pm and 5 – 8 pm\nSunday · by appointment\nJaipur — call or WhatsApp for directions and today's slots.",
    },
  },
  "coaching-focus": {
    name: "Achievers Coaching",
    headline: "Classes 9 to 12 — small batches, weekly tests",
    about: "Maths and Science batches capped so every student is known by name. Weekly tests, marked copies returned, and a trial class before you join.",
    services: "Class 10 Maths — ₹1,500/month\nClass 12 Physics — ₹1,800/month\nClass 9 Science — ₹1,500/month\nClass 11 Chemistry — ₹1,800/month\nSpoken English — ₹1,200/month",
    servicesIntro: "Courses & fees",
    offers: "First trial class free for every new student.",
    cta: "Book a trial class",
    faq: [
      { q: "How big is each batch?", a: "Batches are capped so teachers can check every student's work each week." },
      { q: "Can I try before joining?", a: "Yes — your first trial class is free. Message us the class and subject to book a seat." },
      { q: "How are parents updated?", a: "Test marks and attendance are shared with parents every month." },
      { q: "When do batches run?", a: "Evening batches on weekdays and mornings on weekends — the full timetable is above." },
    ],
    blocks: {
      "Courses": "Classes 9–10 — Maths and Science with weekly tests and marked copies.\nClasses 11–12 — Physics, Chemistry and Maths, board-pattern practice.\nSpoken English — weekend batches for students and working adults.\nDoubt sessions — a weekly slot where any student can bring questions.",
      "Batches": "Class 10 Maths — Mon, Wed, Fri · 5–6 pm\nClass 12 Physics — Tue, Thu, Sat · 6–7 pm\nClass 9 Science — Mon, Wed, Fri · 4–5 pm\nSpoken English — Sat, Sun · 11 am–12 pm",
      "Trial class": "Sit in on a real batch before you join — same teacher, same pace as regular students.\nMessage us on WhatsApp with the class and subject, and we confirm your seat and timing.",
      "Timings & location": "Mon–Sat · 3 – 8:30 pm\nSunday · 10 am – 1 pm\nJaipur — message us on WhatsApp for the centre address and batch availability.",
    },
  },
  "boutique-rail": {
    name: "Rang Boutique",
    headline: "Kurtis, festive wear and stitching that fits",
    about: "Everyday kurtis, a festive rail that changes with the season, and custom stitching measured in store. See a piece you like? Order on WhatsApp.",
    services: "Everyday kurtis — ₹899 onwards\nFestive collection — ₹2,499 onwards\nSarees — ₹1,999 onwards\nCo-ord sets — ₹1,499 onwards\nCustom stitching — ₹799 onwards",
    servicesIntro: "On the rail",
    offers: "Festive collection: buy two kurtis, get the third at half price.",
    cta: "Order on WhatsApp",
    faq: [
      { q: "Can I order on WhatsApp?", a: "Yes — send a screenshot of the piece and your size; we confirm availability and payment before dispatch." },
      { q: "Do you stitch to measure?", a: "Yes, bring your fabric or choose ours. Measurements are taken in store and a trial is included." },
      { q: "Can I exchange a size?", a: "Unworn pieces can be exchanged for size within seven days with the bill." },
      { q: "Where is the store?", a: "We are in Jaipur — message us for the address and today's new arrivals." },
    ],
    blocks: {
      "Collections": "Everyday wear — kurtis and co-ords for work and home.\nFestive rail — richer fabrics and embroidery for occasions.\nSarees — daily-wear cottons to festive silks.\nOrder any piece on WhatsApp; we confirm size and availability first.",
      "New arrivals": "This week's rail — fresh prints and festive pieces, updated as stock changes.\nSend a screenshot on WhatsApp to ask about a size before it sells out.",
      "Gallery": "Pieces on the rail and in the store — your uploaded photos appear here, so customers see real stock.",
      "Timings & location": "Mon–Sat · 10:30 am – 8:30 pm\nSunday · 11 am – 7 pm\nJaipur — message us on WhatsApp for the store location and today's arrivals.",
    },
  },
  "gym-strength": {
    name: "IronWorks Gym",
    headline: "Train strong, at your pace",
    about: "Strength training, personal coaching and flexible plans. Come for a trial session, meet a trainer, and decide after you have seen the floor.",
    services: "Monthly plan — ₹999/month\nQuarterly plan — ₹2,499\nYearly plan — ₹7,999\nPersonal training — ₹6,000/month\nYoga batch — ₹799/month",
    servicesIntro: "Plans & prices",
    offers: "Join this month and get a free personal-training session.",
    cta: "Book a free trial",
    faq: [
      { q: "Is the trial really free?", a: "Yes — one full workout with a trainer, no card details asked. Book your slot on WhatsApp." },
      { q: "What are the gym timings?", a: "Early morning to late night, seven days — exact hours are in the timings section above." },
      { q: "Do plans include a diet chart?", a: "Personal training includes a diet chart. Other plans include a basic nutrition guide." },
      { q: "Can I pause my plan?", a: "Quarterly and yearly plans can be paused once for travel or medical reasons — ask us before you join." },
    ],
    blocks: {
      "Plans": "Monthly — full floor access, all equipment.\nQuarterly — for regulars training through the season.\nYearly — the lowest monthly cost, pause option included.\nPersonal training — one-to-one coaching and a diet chart.\nYour plans and prices replace this text.",
      "Trainers": "Head coach — strength and conditioning, programming for beginners to competitors.\nYoga instructor — morning mobility and breathwork batches.\nYour trainers are introduced by name here, from details you provide.",
      "Free trial": "One full workout before you join — meet a trainer, try the equipment, ask about plans.\nMessage us on WhatsApp to book your trial slot; bring workout shoes and a towel.",
      "Gallery": "The floor, the racks and morning batches — your uploaded photos appear here.",
      "Timings & location": "Mon–Sat · 5 am – 10 pm\nSunday · 7 am – 12 noon\nJaipur — message us on WhatsApp for the exact location and trial slots.",
    },
  },
  "local-services": {
    name: "Seva Home Services",
    headline: "Cleaning, plumbing and repairs — at your door",
    about: "Home cleaning, plumbing and appliance repair by local professionals we know by name. Call for a same-week visit; the rate is agreed before work starts.",
    services: "Home cleaning — ₹999 onwards\nPlumbing visit — ₹399\nAppliance repair — ₹499 onwards\nPainting — ₹18/sq ft\nDeep cleaning, 2BHK — ₹2,999",
    servicesIntro: "Services & rate card",
    offers: "Deep cleaning for a 2BHK at ₹2,999, booked this week.",
    cta: "Book a visit",
    faq: [
      { q: "How is the price decided?", a: "The rate card above covers most jobs. Anything extra is quoted and agreed before work starts." },
      { q: "Which areas do you cover?", a: "The areas listed above. Outside them, ask — we often still come for larger jobs." },
      { q: "How soon can you come?", a: "Most visits are scheduled within the same week; urgent plumbing is prioritised." },
      { q: "Do I pay before the work?", a: "No — you pay after the work is done and you are satisfied." },
    ],
    blocks: {
      "Packages": "Move-in clean — deep cleaning, kitchen degreasing and bathroom descaling in one visit.\nFestival-ready home — cleaning plus painting touch-ups, quoted together.\nMonthly care — a regular cleaning visit on a fixed day each month.\nPackage details and prices are yours to set.",
      "Service area": "Malviya Nagar\nVaishali Nagar\nMansarovar\nC-Scheme\nRaja Park\nJagatpura",
      "Timings & location": "Every day · 8 am – 8 pm\nUrgent plumbing · call us, we try to come the same day\nJaipur — share your area on WhatsApp and we confirm the visit time.",
    },
  },
  "cafe-bakery": {
    name: "Crumb & Craft Café",
    headline: "Fresh bakes, custom cakes and coffee",
    about: "A neighbourhood café and bakery for morning coffee, celebration cakes and party boxes. Message us on WhatsApp with your date and flavour — we confirm before you pay.",
    services: "Custom cake, 1 kg — ₹1,199 onwards\nCroissant — ₹149\nCold coffee — ₹199\nParty box for 10 — ₹1,499\nSourdough loaf — ₹249",
    servicesIntro: "Bakes & prices",
    offers: "Weekday coffee-and-croissant at ₹249 before noon.",
    cta: "Order on WhatsApp",
    faq: [
      { q: "How early should I order a custom cake?", a: "Two days ahead is safest; same-day cakes depend on the day's orders — ask on WhatsApp." },
      { q: "Do you make eggless cakes?", a: "Yes, most flavours can be made eggless. Tell us when you order." },
      { q: "Can I book a table?", a: "Yes — WhatsApp us the day, time and number of guests." },
      { q: "Where are you located?", a: "We are in Jaipur — message us for the exact location and today's bakes." },
    ],
    blocks: {
      "Menu highlights": "Custom cakes — flavours and sizes you choose.\nMorning bakes — croissants and loaves, fresh daily.\nCoffee — hot, cold and filter, all day.",
      "Packages": "Birthday pack — cake, snacks and coffee for your group.\nParty box — bakes for ten, packed for takeaway.\nPack sizes and prices are yours to set.",
      "Gallery": "Cakes and café corners — your uploaded photos appear here.",
      "Timings & location": "Every day · 8 am – 9 pm\nJaipur — message us on WhatsApp for the exact location.",
    },
  },
  "physio-wellness": {
    name: "MoveWell Physiotherapy",
    headline: "Move better, with a plan you understand",
    about: "Assessment first, then hands-on therapy and exercises you can actually follow at home. We explain the plan and the price before sessions begin.",
    services: "First assessment — ₹799\nPhysiotherapy session — ₹999\nSports injury rehab — ₹1,299\nPosture & ergonomics check — ₹699\nHome visit — ₹1,499",
    servicesIntro: "Treatments & prices",
    offers: "First assessment includes a written home-exercise plan.",
    cta: "Book an assessment",
    faq: [
      { q: "What happens in the first visit?", a: "We assess movement and pain, explain what we find, and agree a session plan before treatment." },
      { q: "How many sessions will I need?", a: "It depends on your condition — we review progress every few sessions and adjust the plan with you." },
      { q: "Do you do home visits?", a: "Yes, within the areas we cover. Message us your area to confirm." },
      { q: "How do I book?", a: "Call or WhatsApp us with your preferred day; we confirm and send directions." },
    ],
    blocks: {
      "Treatments": "Back & neck pain — assessment, therapy and strengthening.\nSports injuries — graded rehab back to training.\nPost-surgery rehab — milestones agreed with your surgeon’s guidance.",
      "Packages": "Recovery block — a set of sessions with progress reviews.\nPackage inclusions and prices are yours to state.",
      "Meet your doctor": "Your therapist — name, qualifications and experience you provide appear here.\nApproach — explained in plain language, progress reviewed together.",
      "Timings & location": "Mon–Sat · 9 am – 8 pm\nSunday · by appointment\nJaipur — call or WhatsApp for directions.",
    },
  },
  "men-grooming": {
    name: "SharpLine Grooming",
    headline: "Sharp cuts, clean beard, no waiting around",
    about: "A men's grooming studio for precision cuts, beard shaping and skin care. Book your chair on WhatsApp and walk in on time.",
    services: "Haircut — ₹399\nBeard trim & shaping — ₹249\nCut + beard combo — ₹599\nHair spa — ₹799\nClean-up — ₹499",
    servicesIntro: "Services & prices",
    offers: "Weekday combo: cut plus beard at ₹549 before 4 pm.",
    cta: "Book your chair",
    faq: [
      { q: "Do I need to book?", a: "Walk-ins are welcome; booking on WhatsApp keeps your chair and barber ready." },
      { q: "Can I choose my barber?", a: "Yes — tell us the name when you book and we confirm availability." },
      { q: "What products do you use?", a: "Message us and we will tell you before your visit." },
      { q: "Where are you located?", a: "We are in Jaipur — message us for the exact location and today's slots." },
    ],
    blocks: {
      "Packages": "Monthly sharp — two cuts and two beard trims a month.\nGroom-ready — cut, beard, clean-up and hair spa in one sitting.\nPackage details and prices are yours to set.",
      "Gallery": "Cuts and beard work from our chairs — your uploaded photos appear here.",
      "Timings & location": "Every day · 10 am – 9 pm\nJaipur — message us on WhatsApp for the exact location.",
    },
  },
  "home-cleaning-pro": {
    name: "SparkHome Cleaning",
    headline: "A clean home, booked in minutes",
    about: "Deep cleaning, kitchen and bathroom care, and monthly plans by a local team we know by name. The rate is agreed before work starts.",
    services: "1BHK deep cleaning — ₹2,499\n2BHK deep cleaning — ₹2,999\n3BHK deep cleaning — ₹3,999\nKitchen deep clean — ₹1,499\nBathroom deep clean — ₹799",
    servicesIntro: "Cleaning & rate card",
    offers: "First deep clean: kitchen degreasing included this week.",
    cta: "Book a cleaning",
    faq: [
      { q: "Do you bring cleaning supplies?", a: "Yes — our team brings supplies and equipment; tell us about any surface that needs special care." },
      { q: "How long does a deep clean take?", a: "A 2BHK usually takes four to five hours. We confirm the time when you book." },
      { q: "Which areas do you cover?", a: "The areas listed above. Outside them, ask — we often still come for larger homes." },
      { q: "Do I pay before the work?", a: "No — you pay after the work is done and you are satisfied." },
    ],
    blocks: {
      "Packages": "Move-in clean — deep cleaning before you shift in.\nMonthly care — a regular clean on a fixed day each month.\nFestival-ready — deep clean plus kitchen and bathroom care.\nPackage details and prices are yours to set.",
      "Service area": "Malviya Nagar\nVaishali Nagar\nMansarovar\nC-Scheme\nRaja Park\nJagatpura",
      "Timings & location": "Every day · 8 am – 8 pm\nJaipur — share your area and home size on WhatsApp.",
    },
  },
};
export const sampleServices = (category: string, slug?: string) =>
  (slug ? TEMPLATE_DEMO[slug]?.services : undefined) ??
  SAMPLE_SERVICES[category] ?? "Our main service\nSecond service\nThird service";

const SAMPLE_BUSINESS: Record<string, { name: string; headline: string; about: string }> = {
  "Salon & Spa": { name: "Glow Studio Salon", headline: "Glow Studio Salon — hair, skin and bridal care in Jaipur", about: "A neighbourhood salon for haircuts, colour and facials. Walk in or book on WhatsApp — we confirm your time before you come." },
  "Restaurant & Café": { name: "Annapurna Café", headline: "Annapurna Café — fresh South Indian food in Jaipur", about: "Dosas, filter coffee and family thalis, made fresh through the day. Message us on WhatsApp to book a table." },
  "Clinic & Dental": { name: "SmileCare Dental", headline: "SmileCare Dental — gentle dental care in Jaipur", about: "Cleaning, fillings and check-ups with clear pricing before treatment begins. Call or message us for an appointment." },
  "Coaching & Classes": { name: "Achievers Coaching", headline: "Achievers Coaching — Classes 9 to 12 in Jaipur", about: "Maths and Science batches with weekly tests and personal attention. Book a free trial class to meet the teachers." },
  "Boutique & Fashion": { name: "Rang Boutique", headline: "Rang Boutique — kurtis and festive wear in Jaipur", about: "Everyday kurtis, festive collections and custom stitching. See a piece you like? Order on WhatsApp." },
  "Gym & Fitness": { name: "IronWorks Gym", headline: "IronWorks Gym — train strong in Jaipur", about: "Strength training, personal coaching and flexible plans. Your first trial session is on us." },
  "Home & Local Services": { name: "Seva Home Services", headline: "Seva Home Services — cleaning and repairs in Jaipur", about: "Home cleaning, plumbing and appliance repair by local professionals. Call for a visit this week; the rate is agreed before work starts." },
};
export const sampleBusiness = (category: string, slug?: string) => {
  const d = slug ? TEMPLATE_DEMO[slug] : undefined;
  if (d) return { name: d.name, headline: d.headline, about: d.about };
  return SAMPLE_BUSINESS[category] ?? { name: "Your Business", headline: "Your business, clearly presented", about: "Your business details replace this text in the builder." };
};

const SAMPLE_OFFERS: Record<string, string> = {
  "Salon & Spa": "First visit: 20% off a hair spa, Monday to Thursday.",
  "Restaurant & Café": "Family thali for four at ₹999, every weekday lunch.",
  "Clinic & Dental": "Dental check-up and cleaning together at ₹1,299 this month.",
  "Coaching & Classes": "First trial class free for every new student.",
  "Boutique & Fashion": "Festive collection: buy two kurtis, get the third at half price.",
  "Gym & Fitness": "Join this month and get a free personal-training session.",
  "Home & Local Services": "Deep cleaning for a 2BHK at ₹2,999, booked this week.",
};
export const demoContent = (t: { category: string; name?: string; slug?: string }): SiteContent => {
  const d = t.slug ? TEMPLATE_DEMO[t.slug] : undefined;
  if (d) {
    return {
      headline: d.headline, about: d.about, servicesIntro: d.servicesIntro,
      offers: d.offers, cta: d.cta, blocks: d.blocks, faq: d.faq,
    };
  }
  const b = sampleBusiness(t.category);
  return {
    headline: b.headline, about: b.about,
    servicesIntro: "Our services", offers: SAMPLE_OFFERS[t.category] ?? "", cta: "Book on WhatsApp", blocks: {},
    faq: [
      { q: "Do I need an appointment?", a: "Walk-ins are welcome, but booking on WhatsApp means we keep your time ready before you arrive." },
      { q: "Where are you located?", a: "We are in Jaipur — message us on WhatsApp and we will share the exact location and timings." },
    ],
  };
};

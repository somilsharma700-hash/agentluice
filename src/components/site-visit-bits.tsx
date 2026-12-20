"use client";
/* Interactive bits for the PUBLISHED customer site only (never in
   builder/marketing previews): open-now badge, gallery lightbox,
   enquiry form, sticky mobile action bar. */
import { useEffect, useRef, useState } from "react";
import { Phone, MessageCircle, MapPin, Send, X, ChevronLeft, ChevronRight } from "lucide-react";
import { openStateNow } from "@/lib/site-visit";
import { IdemField } from "@/components/client-bits";
import { inputCls } from "@/components/ui-primitives";

const badgeText = (lines: string[]) => {
  const s = openStateNow(lines);
  if (s.state === "open") return { open: true, label: `Open now · closes ${s.closesAt}` };
  if (s.state === "closed") return { open: false, label: s.opensAt ? `Closed · opens ${s.opensAt}` : "Closed today" };
  return null;
};

export function OpenNowBadge({ lines, palette }: { lines: string[]; palette: string }) {
  // Server-rendered first (IST is deterministic), then kept fresh.
  const [state, setState] = useState(() => badgeText(lines));
  useEffect(() => {
    const tick = () => setState(badgeText(lines));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines.join("|")]);
  const label = state?.label ?? null;
  const open = state?.open ?? false;
  if (!label) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border bg-white px-3 py-1 text-xs font-semibold text-ink"
      style={{ borderColor: `color-mix(in srgb, ${palette} 30%, white)` }} role="status" suppressHydrationWarning>
      <span aria-hidden className={`h-2 w-2 rounded-full ${open ? "bg-emerald-500" : "bg-red-400"}`} />
      {label}
    </span>
  );
}

export function GalleryLightbox({ photos, name, palette }: { photos: string[]; name: string; palette: string }) {
  const [idx, setIdx] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (idx !== null && !d.open) d.showModal();
    if (idx === null && d.open) d.close();
  }, [idx]);
  useEffect(() => {
    if (idx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setIdx((i) => (i === null ? i : (i + 1) % photos.length));
      if (e.key === "ArrowLeft") setIdx((i) => (i === null ? i : (i - 1 + photos.length) % photos.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [idx, photos.length]);
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 @lg:grid-cols-4">
        {photos.slice(0, 8).map((src, i) => (
          <button key={src} type="button" onClick={() => setIdx(i)}
            aria-label={`View photo ${i + 1} of ${Math.min(photos.length, 8)} — ${name}`}
            className={`group relative overflow-hidden rounded-xl text-left ${photos.length === 1 ? "col-span-2 @lg:col-span-4" : i % 2 ? "@lg:mt-6" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`${name} — photo ${i + 1}`} loading="lazy"
              className={`w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${photos.length === 1 ? "aspect-[16/10] @lg:aspect-[21/8]" : i % 2 ? "aspect-[4/5]" : "aspect-[4/4.4]"}`} />
            <span aria-hidden className="absolute right-2 bottom-2 rounded-full bg-black/55 px-2 py-0.5 font-mono text-[11px] text-white">
              {String(i + 1).padStart(2, "0")}
            </span>
          </button>
        ))}
      </div>
      <dialog ref={dialogRef} aria-label={`${name} photo viewer`}
        onClose={() => setIdx(null)} onClick={(e) => { if (e.target === dialogRef.current) setIdx(null); }}
        className="m-auto max-h-[92dvh] w-[min(94vw,880px)] rounded-2xl bg-black p-0 backdrop:bg-black/80">
        {idx !== null && (
          <figure className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photos[idx]} alt={`${name} — photo ${idx + 1}`} className="max-h-[82dvh] w-full object-contain" />
            <figcaption className="flex items-center justify-between px-4 py-3 text-sm text-white/85">
              <span>{name} · {idx + 1} / {Math.min(photos.length, 8)}</span>
              <span className="flex gap-2">
                <button type="button" aria-label="Previous photo" onClick={() => setIdx((idx - 1 + photos.length) % photos.length)}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
                  <ChevronLeft size={18} aria-hidden />
                </button>
                <button type="button" aria-label="Next photo" onClick={() => setIdx((idx + 1) % photos.length)}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
                  <ChevronRight size={18} aria-hidden />
                </button>
                <button type="button" aria-label="Close photo viewer" onClick={() => setIdx(null)}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-white/20" style={{ background: palette }}>
                  <X size={18} aria-hidden />
                </button>
              </span>
            </figcaption>
          </figure>
        )}
      </dialog>
    </>
  );
}

export function EnquiryForm({ action, subdomain, businessName, services, palette, sent, error }: {
  action: (formData: FormData) => Promise<void>;
  subdomain: string; businessName: string; services: string[]; palette: string;
  sent?: boolean; error?: string;
}) {
  if (sent) {
    return (
      <div role="status" className="rounded-xl border bg-white px-5 py-5" style={{ borderColor: `color-mix(in srgb, ${palette} 30%, white)` }}>
        <p className="font-display text-lg font-semibold text-ink">Enquiry sent to {businessName}.</p>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">
          They will contact you on the number you shared. For anything urgent, call or message on WhatsApp.
        </p>
      </div>
    );
  }
  const labelCls = "text-sm font-semibold text-ink";
  return (
    <form action={action} className="rounded-xl border bg-white px-5 py-5" style={{ borderColor: `color-mix(in srgb, ${palette} 24%, white)` }}>
      <IdemField />
      <input type="hidden" name="subdomain" value={subdomain} />
      {/* Honeypot: humans never see or fill this. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</p>}
      <div className="grid gap-4 @md:grid-cols-2">
        <div>
          <label htmlFor="enq-name" className={labelCls}>Your name</label>
          <input id="enq-name" name="name" required minLength={2} maxLength={80} autoComplete="name" className={`${inputCls} mt-1.5`} />
        </div>
        <div>
          <label htmlFor="enq-phone" className={labelCls}>Phone / WhatsApp</label>
          <input id="enq-phone" name="phone" required type="tel" autoComplete="tel" maxLength={20}
            pattern="(\+91[ -]?|91[ -]?|0)?[6-9][0-9]{4}[ -]?[0-9]{5}" title="Enter a 10-digit mobile number starting with 6-9, for example +91 98765 43210"
            placeholder="+91 …" className={`${inputCls} mt-1.5`} />
        </div>
        <div>
          <label htmlFor="enq-email" className={labelCls}>Email <span className="font-normal text-ink-soft">(optional)</span></label>
          <input id="enq-email" name="email" type="email" autoComplete="email" maxLength={160} className={`${inputCls} mt-1.5`} />
        </div>
        {services.length > 0 && (
          <div>
            <label htmlFor="enq-service" className={labelCls}>I am interested in</label>
            <select id="enq-service" name="service" className={`${inputCls} mt-1.5`} defaultValue="">
              <option value="">General enquiry</option>
              {services.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        )}
      </div>
      <div className="mt-4">
        <label htmlFor="enq-message" className={labelCls}>Message</label>
        <textarea id="enq-message" name="message" rows={3} maxLength={1000}
          placeholder={`Hello ${businessName}, I want to ask about…`} className={`${inputCls} mt-1.5`} />
      </div>
      <label className="mt-4 flex min-h-11 items-start gap-2.5 text-sm text-ink-soft">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 shrink-0" />
        <span>{businessName} may contact me about this enquiry by phone or WhatsApp.</span>
      </label>
      <button type="submit"
        className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-transform hover:-translate-y-px"
        style={{ background: palette }}>
        <Send size={15} aria-hidden /> Send enquiry
      </button>
    </form>
  );
}

/** Sticky bottom action bar on phones: the three things a visitor
    actually does. Published site only; hidden on larger screens. */
export function StickyVisitBar({ phone, waHref, directionsHref, palette, showEnquire = true }: {
  phone?: string; waHref?: string; directionsHref?: string; palette: string;
  /** False where no enquiry form exists (e.g. /site/demo): no dead anchor. */
  showEnquire?: boolean;
}) {
  const [pastHero, setPastHero] = useState(false);
  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const items = [
    phone ? { href: `tel:${phone.replace(/[^+0-9]/g, "")}`, label: "Call", Icon: Phone, primary: false } : null,
    waHref ? { href: waHref, label: "WhatsApp", Icon: MessageCircle, primary: true } : null,
    directionsHref ? { href: directionsHref, label: "Directions", Icon: MapPin, primary: false } : null,
    showEnquire ? { href: "#enquiry", label: "Enquire", Icon: Send, primary: false } : null,
  ].filter(Boolean) as { href: string; label: string; Icon: typeof Phone; primary: boolean }[];
  return (
    <nav aria-label="Quick actions"
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(15,23,42,.10)] backdrop-blur transition-transform duration-300 @lg:hidden ${pastHero ? "translate-y-0" : "pointer-events-none translate-y-full"}`}>
      <div className="mx-auto grid max-w-xl" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {items.map(({ href, label, Icon, primary }) => (
          <a key={label} href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-xs font-semibold text-ink">
            <span className="flex h-7 w-12 items-center justify-center rounded-full"
              style={primary ? { background: palette, color: "#fff" } : { color: palette }}>
              <Icon size={17} aria-hidden />
            </span>
            {label}
          </a>
        ))}
      </div>
    </nav>
  );
}

import Link from "next/link";
import { ArrowRight, Mail, MessageCircle, Phone } from "lucide-react";
import { cn } from "@/components/cn";

/* Support band (English only). B-01 copy-truth: direct contact
   buttons render ONLY for real values set in Admin -> Settings.
   While contact is placeholder/demo (isDemo), the placeholder
   phone/WhatsApp/email and demo support hours are never shown as
   callable details — the one working door is the in-product enquiry
   form at /contact (creates a lead for the team). On /contact itself
   that CTA points at plans instead of linking to the same page. */

export type SupportContact = {
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  supportHours: string | null;
  /** True while only placeholder/demo contact values exist (B-01). */
  isDemo?: boolean;
};

export function SupportBand({
  contact,
  variant = "panel",
  onContactPage = false,
}: {
  contact: SupportContact;
  variant?: "panel" | "dark" | "compact";
  /** On /contact itself the enquiry CTA would link to the same page;
      point it at plans instead. */
  onContactPage?: boolean;
}) {
  const dark = variant === "dark";
  const placeholder = Boolean(contact.isDemo);
  // Defence in depth: even if a caller passes placeholder values with
  // isDemo set, they are suppressed here, not rendered as buttons.
  const phone = placeholder ? null : contact.phone;
  const whatsapp = placeholder ? null : contact.whatsapp;
  const email = placeholder ? null : contact.email;
  const supportHours = placeholder ? null : contact.supportHours;
  const whatsappDigits = whatsapp?.replace(/\D/g, "");
  const hasDirect = Boolean(whatsapp || phone || email);

  const actions = (
    <div className="flex flex-wrap items-center gap-2.5">
      {whatsapp && whatsappDigits && (
        <a href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noreferrer"
          className={cn("inline-flex min-h-12 items-center gap-2 rounded-full px-5 py-2.5 text-body font-semibold transition-colors",
            dark ? "bg-paper text-ink hover:bg-accent-soft" : "bg-accent text-white hover:bg-accent-deep")}>
          <MessageCircle size={16} aria-hidden /> WhatsApp us
        </a>
      )}
      {phone && (
        <a href={`tel:${phone.replace(/[\s-]/g, "")}`}
          className={cn("inline-flex min-h-12 items-center gap-2 rounded-full border px-5 py-2.5 text-body font-semibold transition-colors",
            dark ? "border-white/30 text-paper hover:bg-white/10" : "border-line-strong bg-surface text-ink hover:border-accent hover:text-accent-deep")}>
          <Phone size={16} aria-hidden /> Call us · <span className="tabular-nums">{phone}</span>
        </a>
      )}
      {email && (
        <a href={`mailto:${email}`}
          className={cn("inline-flex min-h-12 items-center gap-2 rounded-full border px-5 py-2.5 text-body font-semibold transition-colors",
            dark ? "border-white/30 text-paper hover:bg-white/10" : "border-line-strong bg-surface text-ink hover:border-accent hover:text-accent-deep")}>
          <Mail size={16} aria-hidden /> {email}
        </a>
      )}
      <Link href={onContactPage ? "/plans" : "/contact"}
        className={cn("inline-flex min-h-12 items-center gap-2 rounded-full px-5 py-2.5 text-body font-semibold transition-colors",
          hasDirect
            ? dark ? "text-paper underline underline-offset-4 hover:text-accent-soft" : "text-accent-deep underline underline-offset-4"
            : dark ? "bg-paper text-ink hover:bg-accent-soft" : "bg-accent text-white hover:bg-accent-deep")}>
        {onContactPage ? "See plans & prices" : "Send an enquiry"} <ArrowRight size={15} aria-hidden />
      </Link>
    </div>
  );

  const placeholderNote = placeholder && !onContactPage && (
    <p className={cn("text-note leading-relaxed", dark ? "text-paper-soft" : "text-ink-soft")}>
      Direct phone and WhatsApp details are being set up, so we do not show a
      placeholder number here. Send an enquiry instead — it reaches our team, and we
      reply on the number you share.
    </p>
  );

  if (variant === "compact") {
    return (
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="min-w-[240px] flex-1">
          <p className="text-note leading-relaxed text-ink-soft">
            <span className="font-semibold text-ink">Questions before you buy? Talk to us first.</span>{" "}
            <span>Send an enquiry and our team will get back to you.</span>
            {supportHours && <span> Support hours: {supportHours}.</span>}
          </p>
          {placeholderNote}
        </div>
        {actions}
      </div>
    );
  }

  return (
    <section aria-label="Talk to us first"
      className={cn("rounded-2xl px-5 py-8 sm:px-8 sm:py-10",
        dark ? "band-ink" : "border border-accent-border bg-accent-soft")}>
      <p className={cn("eyebrow", dark && "text-accent-soft")}>Talk to us first</p>
      <h2 className={cn("display-md mt-4 max-w-2xl", dark && "text-paper")}>
        Questions before you buy? Ask us first.
      </h2>
      <p className={cn("mt-3 max-w-2xl text-body leading-relaxed", dark ? "text-paper-soft" : "text-ink-soft")}>
        Ask about plans, total cost or your website before you pay anything.
        Your domain stays in your name, and the full cost is shown before payment.
      </p>
      <div className="mt-6">{actions}</div>
      {placeholderNote && <div className="mt-4 max-w-2xl">{placeholderNote}</div>}
      {supportHours && (
        <p className={cn("mt-5 text-note leading-relaxed", dark ? "text-paper-soft" : "text-ink-soft")}>
          Support hours: {supportHours}.
        </p>
      )}
    </section>
  );
}

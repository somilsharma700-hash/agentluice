import Link from "next/link";
import { ArrowRight, Mail, MessageCircle, Phone } from "lucide-react";
import { cn } from "@/components/cn";

/* Support band (English only). Contact details arrive as props from
   the server (see buyer-trust.tsx) and render only when actually set
   in Admin -> Settings — never an invented number or email, and no
   reply-time promise the team has not committed to. */

export type SupportContact = {
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  supportHours: string | null;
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
  const whatsappDigits = contact.whatsapp?.replace(/\D/g, "");
  const hasDirect = Boolean(contact.whatsapp || contact.phone || contact.email);

  const actions = (
    <div className="flex flex-wrap items-center gap-2.5">
      {contact.whatsapp && whatsappDigits && (
        <a href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noreferrer"
          className={cn("inline-flex min-h-12 items-center gap-2 rounded-full px-5 py-2.5 text-[15px] font-semibold transition-colors",
            dark ? "bg-paper text-ink hover:bg-brass-soft" : "bg-accent text-white hover:bg-accent-deep")}>
          <MessageCircle size={16} aria-hidden /> WhatsApp us
        </a>
      )}
      {contact.phone && (
        <a href={`tel:${contact.phone.replace(/[\s-]/g, "")}`}
          className={cn("inline-flex min-h-12 items-center gap-2 rounded-full border px-5 py-2.5 text-[15px] font-semibold transition-colors",
            dark ? "border-white/30 text-paper hover:bg-white/10" : "border-line-strong bg-surface text-ink hover:border-accent hover:text-accent-deep")}>
          <Phone size={16} aria-hidden /> Call us · <span className="tabular-nums">{contact.phone}</span>
        </a>
      )}
      {contact.email && (
        <a href={`mailto:${contact.email}`}
          className={cn("inline-flex min-h-12 items-center gap-2 rounded-full border px-5 py-2.5 text-[15px] font-semibold transition-colors",
            dark ? "border-white/30 text-paper hover:bg-white/10" : "border-line-strong bg-surface text-ink hover:border-accent hover:text-accent-deep")}>
          <Mail size={16} aria-hidden /> {contact.email}
        </a>
      )}
      <Link href={onContactPage ? "/plans" : "/contact"}
        className={cn("inline-flex min-h-12 items-center gap-2 rounded-full px-5 py-2.5 text-[15px] font-semibold transition-colors",
          hasDirect
            ? dark ? "text-paper underline underline-offset-4 hover:text-brass-soft" : "text-accent-deep underline underline-offset-4"
            : dark ? "bg-paper text-ink hover:bg-brass-soft" : "bg-accent text-white hover:bg-accent-deep")}>
        {onContactPage ? "See plans & prices" : "Send an enquiry"} <ArrowRight size={15} aria-hidden />
      </Link>
    </div>
  );

  if (variant === "compact") {
    return (
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <p className="min-w-[240px] flex-1 text-sm leading-relaxed text-ink-soft">
          <span className="font-semibold text-ink">Questions before you buy? Talk to us first.</span>{" "}
          <span>Send an enquiry and our team will get back to you.</span>
          {contact.supportHours && <span> Support hours: {contact.supportHours}.</span>}
        </p>
        {actions}
      </div>
    );
  }

  return (
    <section aria-label="Talk to us first"
      className={cn("rounded-3xl px-5 py-8 sm:px-8 sm:py-10",
        dark ? "band-ink" : "border border-accent/30 bg-accent-soft/40")}>
      <p className={cn("eyebrow", dark && "text-brass-soft")}>Talk to us first</p>
      <h2 className={cn("display-md mt-4 max-w-2xl", dark && "text-paper")}>
        Questions before you buy? Ask us first.
      </h2>
      <p className={cn("mt-3 max-w-2xl leading-relaxed", dark ? "text-paper-soft" : "text-ink-soft")}>
        Ask about plans, total cost or your website before you pay anything.
        Your domain stays in your name, and the full cost is shown before payment.
      </p>
      <div className="mt-6">{actions}</div>
      {contact.supportHours && (
        <p className={cn("mt-5 text-sm leading-relaxed", dark ? "text-paper-soft" : "text-ink-soft")}>
          Support hours: {contact.supportHours}.
        </p>
      )}
    </section>
  );
}

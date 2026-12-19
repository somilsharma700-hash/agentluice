"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Mail, MessageCircle, Phone } from "lucide-react";
import { cn } from "@/components/cn";

/* Buyer-trust support band with a simple English / Hindi toggle.
   The choice is kept in localStorage + a cookie so it survives page
   changes and reloads. Contact details arrive as props from the
   server (see buyer-trust.tsx) and are rendered only when actually
   set — this component never invents a phone number or email. */

export type SupportContact = {
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  supportHours: string | null;
  legalName: string | null;
};

type Lang = "en" | "hi";
const STORAGE_KEY = "louis-lang";
const EVENT = "louis-lang-change";

const COPY = {
  en: {
    eyebrow: "Talk to us first",
    heading: "Questions before you buy? Ask us — in Hindi or English.",
    body: "Ask about plans, total cost or your website before you pay anything. We reply within one business day. Your domain stays in your name, and the full cost is shown before payment.",
    inquiry: "Send an inquiry",
    call: "Call us",
    whatsapp: "WhatsApp us",
    email: "Email us",
    reply: "Replies within one business day, in Hindi or English.",
    hours: "Support hours",
    operatedBy: "Louis Agent is operated by",
  },
  hi: {
    eyebrow: "पहले बात कीजिए",
    heading: "खरीदने से पहले सवाल है? हिंदी में पूछिए।",
    body: "प्लान, कुल खर्च या अपनी वेबसाइट के बारे में कुछ भी पूछिए — भुगतान से पहले। हम एक कार्य-दिवस के अंदर जवाब देते हैं। डोमेन आपके नाम पर रहता है, और भुगतान से पहले पूरा खर्च साफ़ दिखाया जाता है।",
    inquiry: "पूछताछ भेजिए",
    call: "कॉल कीजिए",
    whatsapp: "WhatsApp कीजिए",
    email: "ईमेल कीजिए",
    reply: "एक कार्य-दिवस के अंदर जवाब — हिंदी या English में।",
    hours: "सहायता का समय",
    operatedBy: "Louis Agent संचालित है",
  },
} as const;

function readLang(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "hi" || saved === "en") return saved;
  } catch { /* storage unavailable; fall through to cookie */ }
  return document.cookie.includes(`${STORAGE_KEY}=hi`) ? "hi" : "en";
}

export function LangToggle({ dark = false }: { dark?: boolean }) {
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => {
    setLang(readLang());
    const onChange = (e: Event) => setLang((e as CustomEvent<Lang>).detail);
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
  }, []);
  const choose = useCallback((next: Lang) => {
    setLang(next);
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* cookie below still applies */ }
    document.cookie = `${STORAGE_KEY}=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    document.documentElement.lang = next === "hi" ? "hi" : "en";
    window.dispatchEvent(new CustomEvent<Lang>(EVENT, { detail: next }));
  }, []);
  return (
    <div
      className={cn("inline-flex shrink-0 rounded-full border p-1", dark ? "border-white/25" : "border-line-strong bg-surface")}
      role="group"
      aria-label="Language / भाषा"
    >
      {([["en", "English"], ["hi", "हिंदी"]] as const).map(([value, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={lang === value}
          onClick={() => choose(value)}
          className={cn(
            "min-h-11 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
            lang === value
              ? dark ? "bg-paper text-ink" : "bg-accent text-white"
              : dark ? "text-paper-soft hover:text-paper" : "text-ink-soft hover:text-ink",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function SupportBand({
  contact,
  variant = "panel",
}: {
  contact: SupportContact;
  variant?: "panel" | "dark" | "compact";
}) {
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => {
    setLang(readLang());
    const onChange = (e: Event) => setLang((e as CustomEvent<Lang>).detail);
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
  }, []);
  const t = COPY[lang];
  const dark = variant === "dark";
  const whatsappDigits = contact.whatsapp?.replace(/\D/g, "");

  const actions = (
    <div className="flex flex-wrap items-center gap-2.5">
      {contact.whatsapp && whatsappDigits && (
        <a
          href={`https://wa.me/${whatsappDigits}`}
          target="_blank"
          rel="noreferrer"
          className={cn(
            "inline-flex min-h-12 items-center gap-2 rounded-full px-5 py-2.5 text-[15px] font-semibold transition-colors",
            dark ? "bg-paper text-ink hover:bg-brass-soft" : "bg-accent text-white hover:bg-accent-deep",
          )}
        >
          <MessageCircle size={16} aria-hidden /> {t.whatsapp}
        </a>
      )}
      {contact.phone && (
        <a
          href={`tel:${contact.phone.replace(/[\s-]/g, "")}`}
          className={cn(
            "inline-flex min-h-12 items-center gap-2 rounded-full border px-5 py-2.5 text-[15px] font-semibold transition-colors",
            dark ? "border-white/30 text-paper hover:bg-white/10" : "border-line-strong bg-surface text-ink hover:border-accent hover:text-accent-deep",
          )}
        >
          <Phone size={16} aria-hidden /> {t.call} · <span className="tabular-nums">{contact.phone}</span>
        </a>
      )}
      {contact.email && (
        <a
          href={`mailto:${contact.email}`}
          className={cn(
            "inline-flex min-h-12 items-center gap-2 rounded-full border px-5 py-2.5 text-[15px] font-semibold transition-colors",
            dark ? "border-white/30 text-paper hover:bg-white/10" : "border-line-strong bg-surface text-ink hover:border-accent hover:text-accent-deep",
          )}
        >
          <Mail size={16} aria-hidden /> {contact.email}
        </a>
      )}
      <Link
        href="/contact"
        className={cn(
          "inline-flex min-h-12 items-center gap-2 rounded-full px-5 py-2.5 text-[15px] font-semibold transition-colors",
          contact.whatsapp || contact.phone || contact.email
            ? dark ? "text-paper underline underline-offset-4 hover:text-brass-soft" : "text-accent-deep underline underline-offset-4"
            : dark ? "bg-paper text-ink hover:bg-brass-soft" : "bg-accent text-white hover:bg-accent-deep",
        )}
      >
        {t.inquiry} <ArrowRight size={15} aria-hidden />
      </Link>
    </div>
  );

  if (variant === "compact") {
    return (
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3" lang={lang === "hi" ? "hi" : undefined}>
        <p className="min-w-0 flex-1 text-sm leading-relaxed text-ink-soft">
          <span className="font-semibold text-ink">{t.heading}</span>{" "}
          <span>{t.reply}</span>
          {contact.supportHours && <span> {t.hours}: {contact.supportHours}.</span>}
        </p>
        <LangToggle />
        {actions}
      </div>
    );
  }

  return (
    <section
      aria-label={t.eyebrow}
      lang={lang === "hi" ? "hi" : undefined}
      className={cn(
        "rounded-3xl px-5 py-8 sm:px-8 sm:py-10",
        dark ? "band-ink" : "border border-accent/30 bg-accent-soft/40",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className={cn("eyebrow", dark && "text-brass-soft")}>{t.eyebrow}</p>
        <LangToggle dark={dark} />
      </div>
      <h2 className={cn("display-md mt-4 max-w-2xl", dark && "text-paper")}>{t.heading}</h2>
      <p className={cn("mt-3 max-w-2xl leading-relaxed", dark ? "text-paper-soft" : "text-ink-soft")}>{t.body}</p>
      <div className="mt-6">{actions}</div>
      {(contact.supportHours || contact.legalName) && (
        <p className={cn("mt-5 text-sm leading-relaxed", dark ? "text-paper-soft" : "text-ink-soft")}>
          {contact.supportHours && <span>{t.hours}: {contact.supportHours}. </span>}
          {contact.legalName && <span>{t.operatedBy} {contact.legalName}.</span>}
        </p>
      )}
    </section>
  );
}

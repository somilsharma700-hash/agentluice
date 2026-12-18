import { Phone, MessageCircle } from "lucide-react";

// Simple deterministic renderer: template palette + client content.
// Same renderer for template preview, builder preview and published site.
export type SiteContent = {
  headline?: string; about?: string; servicesIntro?: string; offers?: string;
  faq?: { q: string; a: string }[]; cta?: string; generatedNote?: string;
};
export function SitePreview({ template, name, category, city, phone, whatsapp, services, content, demo }: {
  template: { palette: string; surface: string; name: string; category: string };
  name: string; category?: string; city?: string; phone?: string; whatsapp?: string;
  services?: string; content: SiteContent; demo?: boolean;
}) {
  const serviceList = (services || "").split("\n").map((x) => x.trim()).filter(Boolean);
  const wa = (whatsapp || phone || "").replace(/[^0-9]/g, "");
  return (
    <div className="overflow-hidden rounded-lg border border-line shadow-sm" style={{ background: template.surface }}>
      <div className="flex items-center justify-between px-5 py-3 text-white" style={{ background: template.palette }}>
        <p className="font-display text-lg font-semibold">{name}</p>
        <p className="hidden text-xs font-medium opacity-90 sm:block">{category || template.category}{city ? ` · ${city}` : ""}</p>
      </div>
      <div className="px-5 py-8 sm:px-8">
        <h2 className="font-display text-3xl leading-tight font-medium tracking-tight text-ink">{content.headline || name}</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">{content.about}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {wa && <a href={`https://wa.me/${wa}`} className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold text-white" style={{ background: template.palette }}><MessageCircle size={15} aria-hidden /> {content.cta || "Book on WhatsApp"}</a>}
          {phone && <a href={`tel:${phone}`} className="inline-flex items-center gap-2 rounded-md border border-line-strong bg-white px-4 py-2 text-sm font-semibold text-ink"><Phone size={15} aria-hidden /> {phone}</a>}
          {!wa && !phone && <span className="rounded-md px-4 py-2 text-sm font-semibold text-white" style={{ background: template.palette }}>{content.cta || "Call to book"}</span>}
        </div>
        {serviceList.length > 0 && (
          <div className="mt-8">
            <h3 className="font-display text-xl font-semibold text-ink">{content.servicesIntro || "Our services"}</h3>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {serviceList.map((s) => <li key={s} className="rounded-md border border-line bg-white/70 px-4 py-3 text-sm font-medium text-ink">{s}</li>)}
            </ul>
          </div>
        )}
        {content.offers && (
          <div className="mt-8 rounded-md border border-dashed px-4 py-3 text-sm text-ink" style={{ borderColor: template.palette }}>
            <strong>Offers:</strong> {content.offers}
          </div>
        )}
        {!!content.faq?.length && (
          <div className="mt-8 space-y-3">
            <h3 className="font-display text-xl font-semibold text-ink">Common questions</h3>
            {content.faq.map((f) => (
              <div key={f.q} className="rounded-md border border-line bg-white/70 px-4 py-3">
                <p className="text-sm font-semibold text-ink">{f.q}</p>
                <p className="mt-1 text-sm text-ink-soft">{f.a}</p>
              </div>
            ))}
          </div>
        )}
        <p className="mt-8 border-t border-line pt-3 text-xs text-ink-soft">
          {demo ? "Demo content — your business details will appear here. " : ""}{content.generatedNote || ""}
        </p>
      </div>
    </div>
  );
}
export const demoContent = (t: { category: string }) => ({
  headline: `Your ${t.category.toLowerCase()} business, clearly presented`,
  about: "This preview uses demo content. In the builder, your business name, city and services replace this text, and suggestion cards adjust the tone.",
  servicesIntro: "Our services", offers: "", faq: [], cta: "Book on WhatsApp", generatedNote: "",
});

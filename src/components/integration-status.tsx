// Honest connection state (re-audit P0-2): sales copy must never read as
// "live/automatic" while an integration is not connected. This shared
// server component reads the real configured-checks in lib/integrations
// and says, in plain English, what will become automatic once connected
// and what our team does by hand until then. Services with no integration
// behind them (Social, Ads, GEO) say so plainly instead of implying a
// system runs them.
import { Badge } from "@/components/ui";
import {
  aiCopyConfigured, registrarConfigured, whatsappConfigured,
} from "@/lib/integrations";

type Row = {
  name: string;
  /** null = no integration exists for this work; the team does it. */
  connected: boolean | null;
  /** Full sentence for the dashboard panel. */
  detail: string;
  /** One short honest line for public service pages. */
  publicLine: string;
};

function rowsFor(slug: string): Row[] {
  switch (slug) {
    case "whatsapp": {
      const on = whatsappConfigured();
      return [{
        name: "Automatic WhatsApp messages",
        connected: on,
        detail: on
          ? "Connected — automatic WhatsApp messaging is being switched on. Until it is live, our team handles your bookings and enquiries by hand."
          : "Not connected yet — automatic WhatsApp messages are not on. Until this is connected, our team handles your bookings and enquiries by hand. There is nothing you need to do.",
        publicLine: on
          ? "Automatic WhatsApp messaging is connected; our team still helps you set up your number."
          : "Automatic WhatsApp messaging is not connected yet — our team handles your bookings and enquiries by hand until it is.",
      }];
    }
    case "website": {
      const registrar = registrarConfigured();
      const ai = aiCopyConfigured();
      return [
        {
          name: "Domain registration",
          connected: registrar,
          // registrarRegister() is still an adapter stub: a key alone
          // does not register anything, so even "connected" must not
          // promise automatic registration.
          detail: registrar
            ? "Connected — automatic domain registration is being switched on. Until it is live, our team registers your domain by hand, in your name."
            : "Not connected yet — your domain choice is saved and our team registers it by hand, in your name. Once this is connected, registration will happen automatically.",
          publicLine: registrar
            ? "Our team registers your domain for you, in your name."
            : "Automatic domain registration is not connected yet — our team registers your domain for you, in your name.",
        },
        {
          name: "AI website wording",
          connected: ai,
          detail: ai
            ? "Connected — a first draft of your website wording can be written automatically. You still review and edit everything before publishing."
            : "Not connected yet — your website starts from ready-made template wording that you edit, and our team can help you write it. Once this is connected, first drafts will be written automatically.",
          publicLine: ai
            ? "A first draft of your wording can be written automatically; you review and edit it."
            : "AI wording is not connected yet — your site starts from template wording you edit, and our team can help write it.",
        },
      ];
    }
    case "social":
      return [{
        name: "Posts and publishing",
        connected: null,
        detail: "Done by our team — planning, designing and publishing your posts is handled by our team by hand. There is no automatic system behind this service, and you approve every post before it goes out.",
        publicLine: "Our team plans, designs and publishes your posts by hand — you approve each one first.",
      }];
    case "ads":
      return [{
        name: "Ad campaigns and reports",
        connected: null,
        detail: "Done by our team — your campaigns are set up and checked by our team by hand, and your report is prepared by the team. No automatic system runs your ads.",
        publicLine: "Our team sets up and checks your ads by hand and prepares your report — no automatic system runs them.",
      }];
    case "geo":
      return [{
        name: "Listings and AI-answer checks",
        connected: null,
        detail: "Done by our team — your listings, service descriptions and FAQs are checked and corrected by our team by hand. There is no automatic system behind this service.",
        publicLine: "Our team checks and corrects your listings and descriptions by hand — there is no automatic system behind this service.",
      }];
    default:
      return [];
  }
}

function statusBadge(connected: boolean | null) {
  if (connected === null) return <Badge tone="neutral">Done by our team</Badge>;
  return connected
    ? <Badge tone="active">Connected</Badge>
    : <Badge tone="pending">Not connected yet</Badge>;
}

/** Dashboard panel: every connection relevant to this service, honestly. */
export function IntegrationStatus({ slug }: { slug: string }) {
  const rows = rowsFor(slug);
  if (!rows.length) return null;
  return (
    <section className="panel mt-4 overflow-hidden" aria-label="How this service is delivered">
      <h2 className="border-b border-line px-5 py-3.5 text-[15px] font-semibold tracking-tight">
        How this service is delivered
      </h2>
      <ul className="divide-y divide-line">
        {rows.map((row) => (
          <li key={row.name} className="px-5 py-4">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              {row.name}
              {statusBadge(row.connected)}
            </p>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">{row.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Public service pages: one small honest line near the hero claim. */
export function IntegrationHonestLine({ slug, className = "" }: { slug: string; className?: string }) {
  const rows = rowsFor(slug);
  if (!rows.length) return null;
  return (
    <p className={`max-w-xl text-sm leading-relaxed text-ink-soft ${className}`}>
      {rows.map((row) => row.publicLine).join(" ")}
    </p>
  );
}

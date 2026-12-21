import type { Metadata } from "next";
import Link from "next/link";
import { SitePreview, type SiteContent } from "@/components/site-preview";
import { DemoGuard } from "./demo-guard";
import { demoEnquiryAction } from "./actions";

/* Public demo website (code route, no DB row needed): a realistic sample
   business so visitors see a full published site — services with prices,
   offer, gallery, timings, open-now badge, directions — without a QA/test
   row or an invented contact number. Glow Studio Salon is fictional and
   labelled as a demo at the top and in the footer; call/WhatsApp buttons
   are inert (DemoGuard) so no real stranger gets demo calls. A real
   customer's site carries their own name, photos, prices and number, and
   its enquiry form sends leads to their CRM. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Glow Studio Salon, Jaipur — sample website by AgentLuice",
  description:
    "A sample published website built with AgentLuice: services and prices, current offer, gallery, timings and directions for a Jaipur salon.",
};

const content: SiteContent = {
  headline: "Hair, skin and bridal — done calmly, priced clearly",
  about:
    "A neighbourhood salon in Malviya Nagar for haircuts, colour, facials and bridal work. Prices are listed before you book, chairs are kept ready for appointments, and walk-ins are welcome when a chair is free. Senior stylists handle colour and bridal; every service starts with a short consultation so the result matches what you asked for.",
  servicesIntro: "Services & prices",
  offers: "First visit: 20% off a hair spa, Monday to Thursday.",
  cta: "Book on WhatsApp",
  faq: [
    { q: "Do I need an appointment?", a: "Walk-ins are welcome, but booking ahead means your chair and stylist are kept ready before you arrive." },
    { q: "Which products do you use for colour?", a: "Ammonia-free colour for global work and a patch test before your first colour service. Ask us on WhatsApp for the exact brands." },
    { q: "Do you take bridal bookings?", a: "Yes — a trial session comes first, then the full look on the day. Wedding-season dates fill early, so enquire with your date." },
    { q: "Where are you located?", a: "Shop 12, Calgiri Marg, Malviya Nagar, Jaipur. Tap Get directions on this page for the exact route." },
  ],
  blocks: {
    Bridal:
      "Bridal makeup, hair and draping — trial session before the day.\nParty makeup for family and guests, booked together.\nSangeet and reception looks — lighter makeup with hair styling.\nTell us your date and we confirm availability before you pay anything.",
    Gallery: "Haircuts, colour and bridal work from our chairs.",
    "Timings & location":
      "Mon–Sat · 10 am – 8 pm\nSunday · 11 am – 6 pm\nShop 12, Calgiri Marg, Malviya Nagar, Jaipur",
  },
  demoLabel:
    "Sample website by AgentLuice — Glow Studio Salon is a sample business and these details are illustrative. Your business gets its own name, photos, prices and number.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ enquiry?: string; msg?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="published-site w-full [&>div:first-child]:rounded-none [&>div:first-child]:border-x-0">
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-ink px-4 py-2.5 text-center text-note text-white">
        <span>
          <strong className="font-semibold">Sample website</strong> — Glow Studio Salon is a sample
          business. Call and WhatsApp buttons are switched off here.
        </span>
        <Link href="/builder" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Build yours like this
        </Link>
        <Link href="/plans" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          See plans
        </Link>
      </div>
      <DemoGuard>
        <SitePreview
          template={{
            slug: "salon-classic",
            name: "Salon Classic",
            category: "Salon & Spa",
            palette: "#17493a",
            surface: "#f6f4ec",
            layout: "classic",
            sections: JSON.stringify(["Hero", "About", "Services", "Bridal", "Gallery", "Offers", "Timings & location", "FAQ", "Contact"]),
          }}
          name="Glow Studio Salon"
          category="Salon & Spa"
          city="Jaipur"
          phone=""
          whatsapp=""
          services={
            "Haircut & styling — ₹499\nGlobal hair colour — ₹1,999\nBalayage — ₹3,499\nFacial & clean-up — ₹999\nHydra facial — ₹2,499\nHair spa — ₹1,299\nKeratin treatment — ₹4,999\nParty makeup — ₹1,499\nBridal makeup — ₹7,999"
          }
          content={content}
          photos={["/samples/salon.webp", "/samples/salon-signature.webp"]}
          semanticHeadings
          subdomain="demo"
          enquiryAction={demoEnquiryAction}
          enquiryState={{ sent: sp.enquiry === "sent", error: sp.enquiry === "error" ? (sp.msg ?? "Please check the form and try again.") : undefined }}
          enquiryDemo
        />
      </DemoGuard>
    </div>
  );
}

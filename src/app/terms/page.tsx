import { Eyebrow } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Terms — AgentLuice",
  description: "AgentLuice terms in plain words: plans and prices, payments, renewal and cancellation, refunds, templates, domains, delivery and approvals.",
  path: "/terms",
});

const rows: [string, string][] = [
  ["The service", "AgentLuice provides monthly and yearly Website, WhatsApp, Social Media, Ads and Google & AI listing (GEO) services for businesses, a template-based website builder, a client dashboard and team delivery through our admin system. The exact deliverables, quantities, limits and turnaround for each plan are shown on the Plans page and in your dashboard; those limits are part of these terms."],
  ["Plans and prices", "Prices shown are in Indian rupees. Advertising spend, WhatsApp message charges and domain charges, where they apply, are shown separately before payment. The price on your order and invoice is the price that applies to that order, even if plan prices change later."],
  ["Payments", "The total is shown before you confirm your order. If no payment is taken at checkout, our team confirms payment with you first and your service starts after that. Your invoice appears in your dashboard."],
  ["Renewal and cancellation", "Plans stay active until the end of the paid period. Nothing renews or charges automatically. Cancel any time from your dashboard; cancellation takes effect at the end of the paid period and your published website is unpublished when the Website plan ends."],
  ["Refunds", "If we cannot deliver a service you paid for, we refund it in full. For a partially delivered period, refunds are assessed on the undelivered part. Approved refunds are returned to the original payment method where the gateway allows it."],
  ["Templates", "Included templates come with the Website plan. Premium templates can be seen in full before purchase, paid once, and licensed for one business website on your account. The licence does not transfer to another business or account, and a refunded premium template can no longer be published."],
  ["Domains", "Domains we register for you are registered in your name and remain yours. You are responsible for renewing domains registered in your name unless renewal is part of your active plan. Your published website is live on your AgentLuice website link (/site/yourbusiness). Custom-domain setup is assisted by our team: we verify ownership with a DNS record we show you and confirm when your domain is serving your website."],
  ["Your content and duties", "You are responsible for the business details, services, prices, images and claims you publish, and for having the right to use them. We do not invent reviews, ratings or results for your website. Do not publish unlawful, misleading or infringing content; we may unpublish content that breaks these terms or the law."],
  ["Delivery and approvals", "Service work appears in your dashboard with its status. Where approval is requested, work is published only after you approve it; if you request changes, we update it and send it back for approval. Delivery timelines depend on you providing the details and approvals we ask for."],
  ["Availability", "We work to keep AgentLuice available and your data backed up, but no online service is uninterrupted. Planned maintenance and provider outages may affect access; your published website and account data are restored from backups if a failure occurs."],
  ["Liability", "To the extent the law allows, our liability for a service is limited to the amount you paid for that service in the period in which the problem occurred. Nothing in these terms limits liability that cannot be limited by law."],
  ["Changes and contact", "We will notify you before any change to these terms takes effect. Questions: use the Contact page. These terms are governed by the laws of India."],
];

export default function Page() {
  return (
    <div className="py-8 sm:py-10">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <Eyebrow rule className="rise">Terms</Eyebrow>
            <h1 className="display-lg rise rise-1 mt-6">
              Terms, <em className="not-italic">in plain words</em>
            </h1>
            <nav aria-label="On this page" className="rise rise-2 mt-10 hidden lg:block">
              <ul>
                {rows.map(([t], i) => (
                  <li key={t} className="border-t border-line">
                    <a href={`#terms-${i + 1}`} className="flex items-baseline gap-3 py-3 text-sm font-medium text-ink-soft transition-colors hover:text-accent-deep">
                      <span className="section-index">{String(i + 1).padStart(2, "0")}</span>
                      {t}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
        <div className="lg:col-span-8">
          {rows.map(([t, b], i) => (
            <section key={t} id={`terms-${i + 1}`} className="scroll-mt-28 border-t border-line py-8 first:border-line-strong">
              <p className="font-mono text-xs font-semibold tracking-[0.2em] text-accent">{String(i + 1).padStart(2, "0")}</p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight">{t}</h2>
              <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">{b}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

/* Footer/support contact come from admin settings; refresh within a minute of an admin change. */
export const revalidate = 60;

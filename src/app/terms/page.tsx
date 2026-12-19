import { Eyebrow } from "@/components/ui";

const rows: [string, string][] = [
  ["The service", "Louis Agent provides monthly and yearly Website, WhatsApp, Social Media, Ads and GEO / AI services for businesses, a template-based website builder, a client dashboard and team delivery through our admin system. The exact deliverables, quantities, limits and turnaround for each plan are shown on the Plans page and in your dashboard; those limits are part of these terms."],
  ["Plans and prices", "Prices shown are in Indian rupees. Taxes, advertising spend, WhatsApp message charges and domain charges, where they apply, are shown separately before any real payment. The price on your order and invoice is the price that applies to that order, even if plan prices change later."],
  ["Payments", "Payment gateway connection is pending. Until it is connected, checkout completes as a test payment and no money is charged; test payments are labelled as test payments in your dashboard, notifications and invoices. When online payment opens, the total \u2014 including any taxes \u2014 will be shown before you pay, and a service activates only after payment is confirmed."],
  ["Renewal and cancellation", "Plans stay active until the end of the paid period. Nothing renews or charges automatically. Cancel any time from your dashboard; cancellation takes effect at the end of the paid period and your published website is unpublished when the Website plan ends."],
  ["Refunds", "If we cannot deliver a service you paid for, we refund it in full. For a partially delivered period, refunds are assessed on the undelivered part. Approved refunds are returned to the original payment method where the gateway allows it."],
  ["Templates", "Included templates come with the Website plan. Premium templates are previewed before purchase, paid once, and licensed for one business website on your account. The licence does not transfer to another business or account, and a refunded premium template can no longer be published."],
  ["Domains", "Domains we register for you are registered in your name and remain yours. You are responsible for renewing domains registered in your name unless renewal is part of your active plan. Connecting your own domain requires DNS records we show you; we verify ownership before it goes live."],
  ["Your content and duties", "You are responsible for the business details, services, prices, images and claims you publish, and for having the right to use them. We do not invent reviews, ratings or results for your website. Do not publish unlawful, misleading or infringing content; we may unpublish content that breaks these terms or the law."],
  ["Delivery and approvals", "Service work appears in your dashboard with its status. Where approval is requested, work is published only after you approve it; if you request changes, we update it and send it back for approval. Delivery timelines depend on you providing the details and approvals we ask for."],
  ["Availability", "We work to keep Louis Agent available and your data backed up, but no online service is uninterrupted. Planned maintenance and provider outages may affect access; your published website and account data are restored from backups if a failure occurs."],
  ["Liability", "To the extent the law allows, our liability for a service is limited to the amount you paid for that service in the period in which the problem occurred. Nothing in these terms limits liability that cannot be limited by law."],
  ["Changes and contact", "We will notify you before any change to these terms takes effect. Questions: use the Contact page. These terms are governed by the laws of India."],
];

export default function Page() {
  return (
    <div className="py-14 sm:py-20">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <Eyebrow rule className="rise">Terms</Eyebrow>
            <h1 className="display-lg rise rise-1 mt-6">
              Terms, <em className="text-accent-deep italic">in plain words</em>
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
              <p className="font-mono text-xs font-semibold tracking-[0.2em] text-brass">{String(i + 1).padStart(2, "0")}</p>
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

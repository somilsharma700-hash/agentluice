import { Eyebrow } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Privacy policy — Agent Louis",
  description: "What Agent Louis collects, why we use it, what our team can see, how long we keep it, and your rights — in plain words. We do not sell your personal data.",
  path: "/privacy",
});

const rows: [string, string][] = [
  ["What we collect", "Your name, email, phone or WhatsApp number, business details you enter (business name, type, city, services), your orders, invoices, domains, website drafts and published content, support messages, and basic technical records needed to keep your account secure (login attempts and session records)."],
  ["Why we use it", "To run your account, deliver the services you choose, raise invoices, set up your website and domain, reply to support messages, prevent misuse of the platform, and meet our legal duties. We do not sell your personal data."],
  ["Your account and services", "Your dashboard, orders, invoices, domains and websites belong to your account. Another user cannot open them; ownership is checked on every request."],
  ["What our team can see", "Inquiries and orders reach our team dashboard so we can deliver your service and raise invoices. Support messages are visible to our team. Access to account content is limited to team members who need it for delivery or support, and privileged actions are recorded in an audit log."],
  ["Service providers", "We use hosting, database, email, payment, domain and AI providers to run Agent Louis. They process data only to provide those services to us. When a provider is not connected, that feature works inside your dashboard only and we say so at the point of use."],
  ["Your domain and content", "Domains we register for you are set up in your name. Your business content remains yours; you can ask us for an export of your account data."],
  ["How long we keep it", "Account, order and invoice records are kept while your account is active and afterwards as needed for our records. Login attempts are deleted after 7 days, read notifications after 180 days, and completed background job records after 90 days. Website version history keeps your published versions and your newest 50 draft versions."],
  ["Your rights", "You may ask to access, correct or delete your personal data, or withdraw consent for optional processing, by contacting us through the Contact page. Some records (for example invoices) must be kept where the law requires it; we will tell you if that applies."],
  ["Security", "Passwords are stored hashed, sessions can be revoked, admin access is separate from client access, and uploads and payments are validated on our servers. No system is perfectly secure; if we discover a breach affecting your data, we will inform you and the authorities as the law requires."],
  ["Cookies", "We use only the cookies needed to keep you signed in and to remember your choices. We do not use advertising cookies."],
  ["Children", "Agent Louis is for business owners and is not directed at children."],
  ["Changes and contact", "We will notify you before any change to this policy takes effect. Questions: use the Contact page and mark your message \u201cPrivacy\u201d; we will respond within a reasonable time."],
];

export default function Page() {
  return (
    <div className="py-14 sm:py-20">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <Eyebrow rule className="rise">Privacy</Eyebrow>
            <h1 className="display-lg rise rise-1 mt-6">
              Privacy, <em className="not-italic">in plain words</em>
            </h1>
            <nav aria-label="On this page" className="rise rise-2 mt-10 hidden lg:block">
              <ul>
                {rows.map(([t], i) => (
                  <li key={t} className="border-t border-line">
                    <a href={`#privacy-${i + 1}`} className="flex items-baseline gap-3 py-3 text-sm font-medium text-ink-soft transition-colors hover:text-accent-deep">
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
            <section key={t} id={`privacy-${i + 1}`} className="scroll-mt-28 border-t border-line py-8 first:border-line-strong">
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

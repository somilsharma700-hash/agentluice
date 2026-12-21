import { ContactForm } from "@/components/contact-form";
import { inquiryAction } from "@/lib/pdf-actions";
import {Notice, inputCls, Eyebrow} from "@/components/ui";
import { IdemField, SubmitButton } from "@/components/client-bits";
import { BuyerTrust, loadPublicSettings } from "@/components/buyer-trust";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Contact — AgentLuice",
  description: "Send an enquiry about AgentLuice Website, WhatsApp, Social Media, Ads or Google & AI listing (GEO) plans for your local business.",
  path: "/contact",
});

const labelCls = "meta-label block text-ink";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const [sp, settings] = await Promise.all([searchParams, loadPublicSettings()]);
  // Direct contact from Admin -> Settings; empty values are hidden,
  // never replaced with a placeholder number.
  // B-01: placeholder/demo contact is never shown as a real direct door.
  const direct: [string, string, string][] = settings.contactIsDemo ? [] : [
    ...(settings.whatsapp ? [["WhatsApp", settings.whatsapp, `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`] as [string, string, string]] : []),
    ...(settings.phone ? [["Call", settings.phone, `tel:${settings.phone.replace(/[\s()-]/g, "")}`] as [string, string, string]] : []),
    ...(settings.email ? [["Email", settings.email, `mailto:${settings.email}`] as [string, string, string]] : []),
  ];
  return (
    <div className="py-10 sm:py-14">
      <div className="grid gap-8 md:grid-cols-12 md:gap-8 lg:gap-8">
        {/* Editorial header */}
        <div className="md:col-span-5">
          <div className="md:sticky md:top-28">
            <Eyebrow rule className="rise">Contact</Eyebrow>
            <h1 className="display-lg rise rise-1 mt-6">Send an enquiry</h1>
            <p className="lede rise rise-2 mt-5 max-w-md">
              Tell us about your business and the service you are interested in. Your enquiry reaches our team, and we will get back to you.
            </p>
            <ol className="rise rise-3 mt-10 max-w-md">
              {[
                "Your enquiry reaches our team — no account or payment needed to ask.",
                "We usually reply within one business day, on the phone or WhatsApp number you share, with the right plan and the full price.",
                "You approve before anything starts. Nothing is charged without your confirmation.",
              ].map((x, i) => (
                <li key={x} className="flex items-baseline gap-4 border-t border-line py-4 text-body text-ink-soft">
                  <span className="text-sm font-bold text-accent-deep">{String(i + 1).padStart(2, "0")}</span>
                  {x}
                </li>
              ))}
            </ol>
            {direct.length > 0 && (
              <div className="rise rise-3 mt-8 max-w-md">
                <p className="meta-label text-ink">Or reach us directly</p>
                <ul className="mt-2">
                  {direct.map(([label, value, href]) => (
                    <li key={label} className="border-t border-line">
                      <a href={href} {...(label === "WhatsApp" ? { target: "_blank", rel: "noreferrer" } : {})}
                        className="flex min-h-11 items-center justify-between gap-4 py-2 text-body font-medium text-ink hover:text-accent-deep">
                        <span>{label}</span>
                        <span className="tabular-nums">{value}</span>
                      </a>
                    </li>
                  ))}
                </ul>
                {!settings.contactIsDemo && settings.supportHours && (
                  <p className="mt-2 text-sm text-ink-soft">Support hours: {settings.supportHours}</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Form */}
        <div className="md:col-span-7">
          <div className="space-y-3">
            {sp.error && <Notice tone="err">{sp.error}</Notice>}
            {sp.sent && <Notice>Thank you — your enquiry has reached our team.</Notice>}
          </div>
          <div className="pub-card mt-2 p-6 sm:p-9">
            <ContactForm action={inquiryAction} />
          </div>
        </div>
      </div>
      <div className="mt-14">
        <BuyerTrust onContactPage />
      </div>
    </div>
  );
}

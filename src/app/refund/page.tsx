import Link from "next/link";
import { Eyebrow } from "@/components/ui";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Refunds — Agent Louis",
  description: "Agent Louis refund policy in plain words: what is refunded in full, how partial delivery is assessed, and how to ask.",
  path: "/refund",
});

const rows: [string, string][] = [
  ["If we cannot deliver", "If we cannot deliver a service you paid for, we refund it in full. You do not need to argue your case — tell us through the Contact page or your dashboard support, and we confirm the refund in writing."],
  ["Partly delivered periods", "For a period that was partly delivered, the refund is assessed on the undelivered part. For example, if a monthly service stops halfway through the month through our fault, the remaining half is refunded."],
  ["Premium templates", "Premium templates can be seen in full before purchase. If a premium template you paid for cannot be published because of a fault on our side, it is refunded in full and the licence ends."],
  ["Domains and ad spend", "Domain registration fees and advertising spend are paid to third parties in your name, so they cannot be refunded by us once spent. We always show these amounts separately before you confirm, so there are no surprises."],
  ["How refunds are paid", "Approved refunds are returned to the original payment method where the payment gateway allows it. We tell you the amount and the expected timeline when the refund is approved."],
  ["Cancelling instead", "You can cancel any plan from your dashboard at any time. Cancellation takes effect at the end of the paid period, nothing renews automatically, and your published website stays live until the Website plan ends."],
];

export default function Page() {
  return (
    <div className="py-14 sm:py-20">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <Eyebrow rule className="rise">Refunds</Eyebrow>
            <h1 className="display-lg rise rise-1 mt-6">Refunds, <em className="not-italic">in plain words</em></h1>
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-ink-soft">
              No fine print tricks. If we cannot deliver what you paid for, you get your money back.
            </p>
            <p className="mt-6 text-sm">
              <Link href="/contact" className="font-semibold text-accent-deep underline">Ask about a refund</Link>
              {" · "}
              <Link href="/terms" className="font-semibold text-accent-deep underline">Read the terms</Link>
            </p>
          </div>
        </div>
        <div className="lg:col-span-8">
          {rows.map(([t, body], i) => (
            <section key={t} className="border-t border-line py-7 first:border-t-0 first:pt-0">
              <p className="section-index">{String(i + 1).padStart(2, "0")}</p>
              <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">{t}</h2>
              <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-soft">{body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

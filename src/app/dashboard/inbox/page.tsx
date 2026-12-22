import Link from "next/link";
import { ArrowRight, MessageCircle, Phone } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ci } from "@/lib/search";
import { fmtIstDateTime } from "@/lib/report-period";
import { Badge, EmptyState, Notice, buttonVariants } from "@/components/ui";
import { SearchField } from "@/components/search-field";
import { setEnquiryStatusAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Enquiry inbox — AgentLuice" };

/* WhatsApp inbox: enquiries from the client's own published website,
   in one place, each with a one-tap WhatsApp reply and call button.
   Honest boundary, stated on the page: WhatsApp chats themselves stay
   in the client's WhatsApp app — AgentLuice does not receive or read
   them. Only this client's website enquiries are shown (same rule as
   the report: userId + source "Published website"). */
const FILTERS = [
  { key: "", label: "All" },
  { key: "NEW", label: "New" },
  { key: "CONTACTED", label: "Contacted" },
  { key: "QUALIFIED", label: "Good enquiry" },
  { key: "LOST", label: "Closed" },
] as const;
const STATUS_LABEL: Record<string, string> = {
  NEW: "New", CONTACTED: "Contacted", QUALIFIED: "Good enquiry",
  PROPOSAL: "Proposal sent", CONVERTED: "Customer", LOST: "Closed",
};

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 120);
  const status = FILTERS.some((f) => f.key === sp.status) ? sp.status : "";
  const baseWhere = { userId: user.id, source: "Published website" };
  const [leads, total, newCount, published] = await Promise.all([
    db.lead.findMany({
      where: {
        ...baseWhere,
        ...(status ? { status } : {}),
        ...(q ? { OR: [{ name: ci(q) }, { phone: ci(q) }, { message: ci(q) }, { business: ci(q) }] } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    db.lead.count({ where: baseWhere }),
    db.lead.count({ where: { ...baseWhere, status: "NEW" } }),
    db.site.count({ where: { userId: user.id, status: "PUBLISHED" } }),
  ]);
  const back = `/dashboard/inbox${status || q ? `?${new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}) })}` : ""}`;
  const filterHref = (key: string) =>
    `/dashboard/inbox${key || q ? `?${new URLSearchParams({ ...(key ? { status: key } : {}), ...(q ? { q } : {}) })}` : ""}`;

  return (
    <div className="rise">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
        <div>
          <h1 className="display-md">Enquiry inbox</h1>
          <p className="mt-0.5 max-w-xl text-note leading-relaxed text-ink-soft">
            Enquiries from your website land here. Reply on WhatsApp or call in one tap —
            the chat itself stays in your WhatsApp app.
          </p>
        </div>
        <Link href="/dashboard/reports" className="inline-flex min-h-11 items-center gap-1 text-note font-semibold text-accent-deep underline-offset-2 hover:underline">
          View outcome report <ArrowRight size={13} aria-hidden />
        </Link>
      </div>
      {sp.error && <div className="mt-3"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-3"><Notice>{sp.notice}</Notice></div>}

      <p className="mt-3 flex flex-wrap gap-1.5 text-xs font-medium tabular-nums" aria-label="Inbox summary">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1">
          <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${newCount > 0 ? "bg-warn" : "bg-line-strong"}`} />
          {newCount} new {newCount === 1 ? "enquiry" : "enquiries"}
        </span>
        <span className="inline-flex items-center rounded-full border border-line bg-surface px-2.5 py-1">
          {total} total
        </span>
      </p>

      <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-3">
        <SearchField action="/dashboard/inbox" q={q} placeholder="Name, phone or message…"
          hidden={status ? { status } : undefined} />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
          {FILTERS.map((f) => (
            <Link key={f.key || "all"} href={filterHref(f.key)}
              aria-current={status === f.key ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full border px-3.5 text-note font-semibold ${status === f.key ? "border-accent bg-accent text-white" : "border-line-strong bg-surface text-ink-soft hover:border-accent hover:text-accent-deep"}`}>
              {f.label}
            </Link>
          ))}
        </div>
      </div>

      {leads.length ? (
        <ul className="panel mt-4 divide-y divide-line">
          {leads.map((l) => {
            const digits = l.phone.replace(/[^0-9]/g, "");
            const waDigits = digits.length === 10 ? "91" + digits : digits;
            const replyText = encodeURIComponent(`Hello ${l.name}, thank you for your enquiry. How can we help you?`);
            return (
              <li key={l.id} className="px-4 py-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-bold text-accent-deep">
                    {l.name.trim().charAt(0).toUpperCase() || "?"}
                  </span>
                  <span className="font-semibold">{l.name}</span>
                  <Badge tone={l.status === "NEW" ? "pending" : l.status === "QUALIFIED" || l.status === "CONVERTED" ? "active" : "neutral"}>
                    {STATUS_LABEL[l.status] ?? l.status}
                  </Badge>
                  <span className="text-xs text-ink-faint tabular-nums">{fmtIstDateTime(l.createdAt)}</span>
                </div>
                <p className="mt-1.5 text-note text-ink-soft tabular-nums">{l.phone}</p>
                {l.message && <p className="mt-1 max-w-2xl text-note leading-relaxed text-ink-soft">{l.message}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {waDigits && (
                    <a href={`https://wa.me/${waDigits}?text=${replyText}`} target="_blank" rel="noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-accent px-4 text-note font-semibold text-white transition-colors hover:bg-accent-deep">
                      <MessageCircle size={15} aria-hidden /> Reply on WhatsApp
                    </a>
                  )}
                  {digits && (
                    <a href={`tel:${l.phone}`}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-4 text-note font-semibold text-accent-deep">
                      <Phone size={15} aria-hidden /> Call
                    </a>
                  )}
                  {l.status === "NEW" && (
                    <StatusButton id={l.id} status="CONTACTED" back={back} label="Mark contacted" />
                  )}
                  {(l.status === "NEW" || l.status === "CONTACTED") && (
                    <StatusButton id={l.id} status="QUALIFIED" back={back} label="Good enquiry" />
                  )}
                  {l.status !== "LOST" && l.status !== "CONVERTED" && (
                    <StatusButton id={l.id} status="LOST" back={back} label="Close — not interested" />
                  )}
                  {l.status === "LOST" && (
                    <StatusButton id={l.id} status="NEW" back={back} label="Reopen" />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : total === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="No enquiries yet."
            action={
              <Link href={published > 0 ? "/dashboard/domain" : "/dashboard/builder"} className={buttonVariants({ size: "sm" })}>
                {published > 0 ? "Get my website link to share" : "Build my website"}
              </Link>
            }>
            {published > 0
              ? "Share your website link — enquiries from its form will land here, ready to reply on WhatsApp."
              : "Publish your website and enquiries from its form will land here, ready to reply on WhatsApp."}
          </EmptyState>
        </div>
      ) : (
        <div className="mt-4">
          <EmptyState
            title="No enquiries match."
            action={<Link href="/dashboard/inbox" className={buttonVariants({ variant: "outline", size: "sm" })}>Show all enquiries</Link>}>
            Nothing matches {q ? `“${q}”` : "this filter"}{status && q ? " with this status" : ""}. Clear the search or filter to see every enquiry.
          </EmptyState>
        </div>
      )}
    </div>
  );
}

function StatusButton({ id, status, back, label }: { id: string; status: string; back: string; label: string }) {
  return (
    <form action={setEnquiryStatusAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="back" value={back} />
      <button className="inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-surface px-3.5 text-note font-semibold text-ink-soft transition-colors hover:border-accent hover:text-accent-deep">
        {label}
      </button>
    </form>
  );
}

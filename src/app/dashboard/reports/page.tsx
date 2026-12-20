import Link from "next/link";
import { ArrowRight, MessageCircle, Phone } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { rupees } from "@/lib/catalog";
import { getClientReport } from "@/lib/client-report";
import { fmtIstDate, fmtIstDateTime, type ReportRange } from "@/lib/report-period";
import { DELIVERABLE_LABEL, ORDER_LABEL, TASK_LABEL, label } from "@/lib/status";
import { Badge, MetaLabel, buttonVariants } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reports — AgentLuice" };

// Client report: leads, orders, payment and work — all four, every
// time, even when the honest answer for a section is "none yet".
// Numbers come only from this client's own records (see
// lib/client-report.ts); nothing here is estimated.
export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const range: ReportRange = sp.range === "weekly" ? "weekly" : sp.range === "monthly" ? "monthly" : "daily";
  const r = await getClientReport(user.id, range);
  const periodLabel =
    range === "daily"
      ? `Today · ${fmtIstDate(r.period.start)}`
      : `Last ${range === "weekly" ? 7 : 30} days · ${fmtIstDate(r.period.start)} – ${fmtIstDate(new Date(r.period.end.getTime() - 1))}`;
  const vsLabel = range === "daily" ? "vs yesterday" : range === "weekly" ? "vs previous 7 days" : "vs previous 30 days";
  const delta = (now: number, prev: number) =>
    now === prev ? `same ${vsLabel}` : `${now > prev ? "+" : ""}${now - prev} ${vsLabel}`;

  const summary: [string, string, string, string][] = [
    ["Leads", String(r.leadsTotal), delta(r.leadsTotal, r.leadsPrev), "#leads"],
    ["Orders", String(r.orders.length), delta(r.orders.length, r.ordersPrev), "#orders"],
    [
      "Payment received",
      rupees(r.paidRealPaise),
      r.paidTestCount > 0
        ? `${r.paidTestCount} test payment${r.paidTestCount === 1 ? "" : "s"} excluded`
        : `${r.paidRealCount} paid order${r.paidRealCount === 1 ? "" : "s"}`,
      "#orders",
    ],
    ["Work recorded", String(r.deliverables.length), delta(r.deliverables.length, r.deliverablesPrev), "#work"],
  ];

  return (
    <div className="rise">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <h1 className="display-md">Your report</h1>
          <p className="mt-0.5 text-[13px] text-ink-soft">
            Your leads, orders, payment and work — from your own account records.
          </p>
        </div>
        <div className="flex gap-1 rounded-xl border border-line bg-surface p-1" role="group" aria-label="Report period">
          {(["daily", "weekly", "monthly"] as const).map((x) => (
            <Link
              key={x}
              href={`/dashboard/reports?range=${x}`}
              aria-current={range === x ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold ${
                range === x ? "bg-accent-soft text-accent-deep" : "text-ink-soft hover:text-ink"
              }`}
            >
              {x === "daily" ? "Daily" : x === "weekly" ? "Weekly" : "Monthly"}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium tabular-nums">{periodLabel}</p>
        <a href={`/dashboard/reports/export?range=${range}`} className="inline-flex min-h-11 items-center rounded-lg border border-line-strong px-3 text-sm font-semibold text-accent-deep">
          Download CSV
        </a>
      </div>

      <section aria-label="Report summary" className="panel mt-3 overflow-hidden">
        <dl className="grid grid-cols-2 divide-line max-lg:[&>*:nth-child(odd)]:border-r lg:grid-cols-4 lg:divide-x">
          {summary.map(([dt, dd, note, href], i) => (
            <div key={dt} className={`px-4 py-3.5 ${i >= 2 ? "border-t border-line lg:border-t-0" : ""}`}>
              <dt className="text-xs font-medium text-ink-soft">
                <a href={href} className="tap-inline underline-offset-2 hover:text-accent-deep hover:underline" aria-label={`${dt}: ${dd}. See the records behind this number`}>{dt}</a>
              </dt>
              <dd className="mt-1 text-[24px] leading-none font-semibold tracking-tight tabular-nums">{dd}</dd>
              <dd className="mt-1 text-[11px] font-medium text-ink-faint">{note}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-4 py-2.5 text-xs text-ink-soft tabular-nums">
          <span>{r.activeServices} active service{r.activeServices === 1 ? "" : "s"}</span>
          <span>{r.waitingNow} waiting for your approval</span>
          <span>{r.pendingCount} payment{r.pendingCount === 1 ? "" : "s"} pending{r.pendingCount ? ` (${rupees(r.pendingPaise)})` : ""}</span>
          <span>{r.openTickets} open support ticket{r.openTickets === 1 ? "" : "s"}</span>
          <span>{r.sitesPublished} website{r.sitesPublished === 1 ? "" : "s"} published</span>
        </div>
      </section>


      {range !== "daily" && (
        <section aria-label="Day by day" className="panel mt-4 p-4">
          <h2 className="text-[15px] font-semibold tracking-tight">Day by day</h2>
          <p className="mt-1 text-sm text-ink-soft">Leads, orders and work recorded each day (India time). The totals above are the sum of these days.</p>
          <div className="mt-3 flex items-end gap-1" role="img" aria-label={r.buckets.map((b) => `${fmtIstDate(b.day)}: ${b.leads} leads, ${b.orders} orders, ${b.work} work`).join("; ")}>
            {r.buckets.map((b) => {
              const max = Math.max(1, ...r.buckets.map((x) => x.leads + x.orders + x.work));
              const h = (n: number) => `${Math.max(n ? 6 : 0, Math.round((n / max) * 72))}px`;
              return (
                <div key={b.day.getTime()} className="flex min-w-0 flex-1 flex-col items-center gap-1" title={`${fmtIstDate(b.day)} · ${b.leads} leads · ${b.orders} orders · ${b.work} work`}>
                  <div className="flex h-[76px] w-full max-w-8 flex-col-reverse overflow-hidden rounded-t bg-surface-2">
                    <div className="bg-accent" style={{ height: h(b.leads) }} />
                    <div className="bg-brass" style={{ height: h(b.orders) }} />
                    <div className="bg-mint" style={{ height: h(b.work) }} />
                  </div>
                  <span className="text-[10px] text-ink-faint tabular-nums">{b.day.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric" })}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-ink-soft">
            <span><span aria-hidden className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-accent" />Leads</span>
            <span><span aria-hidden className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-brass" />Orders</span>
            <span><span aria-hidden className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-mint" />Work recorded</span>
          </p>
        </section>
      )}

      <section id="leads" aria-label="Leads" className="panel mt-4 scroll-mt-24 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-semibold tracking-tight">Leads</h2>
          <MetaLabel as="p" className="text-ink-faint">
            {r.leadsTotal} in this period · {r.leadsNew} new{r.leadsTotal > r.leads.length ? ` · showing latest ${r.leads.length}` : ""}
          </MetaLabel>
        </div>
        <p className="mt-1 text-sm text-ink-soft">Enquiries visitors sent from your published website.</p>
        {r.leads.length ? (
          <ul className="mt-2 divide-y divide-line">
            {r.leads.map((l) => {
              const digits = l.phone.replace(/[^0-9]/g, "");
              return (
                <li key={l.id} className="py-3 text-sm first:pt-2 last:pb-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-semibold">{l.name}</span>
                    <Badge tone={l.status === "NEW" ? "pending" : "neutral"}>
                      {l.status.replaceAll("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}
                    </Badge>
                    <span className="text-xs text-ink-faint tabular-nums">{fmtIstDateTime(l.createdAt)}</span>
                    <span className="ml-auto flex gap-2">
                      {digits && (
                        <a href={`tel:${l.phone}`} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-line-strong px-3 font-semibold text-accent-deep">
                          <Phone size={14} aria-hidden /> Call
                        </a>
                      )}
                      {digits && (
                        <a
                          href={`https://wa.me/${digits.length === 10 ? "91" + digits : digits}`}
                          target="_blank" rel="noreferrer"
                          className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-line-strong px-3 font-semibold text-accent-deep"
                        >
                          <MessageCircle size={14} aria-hidden /> WhatsApp
                        </a>
                      )}
                    </span>
                  </div>
                  <p className="mt-1 text-ink-soft tabular-nums">{l.phone}</p>
                  {l.message && <p className="mt-1 leading-relaxed text-ink-soft">{l.message}</p>}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            No leads in this period. When a visitor sends an enquiry from your published website, it appears here with their number.
          </p>
        )}
      </section>

      <section id="orders" aria-label="Orders and payment" className="panel mt-4 scroll-mt-24 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-semibold tracking-tight">Orders &amp; payment</h2>
          <Link href="/dashboard/orders" className="text-sm font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">
            All orders &amp; invoices
          </Link>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-sm lg:grid-cols-4">
          {[
            ["Orders", String(r.orders.length)],
            ["Payment received", rupees(r.paidRealPaise)],
            ["Pending payment", r.pendingCount ? `${r.pendingCount} · ${rupees(r.pendingPaise)}` : "None"],
            ["Refunded", r.refundedPaise ? rupees(r.refundedPaise) : "None"],
          ].map(([dt, dd]) => (
            <div key={dt} className="rounded-xl bg-surface-2 px-3 py-2.5">
              <dt className="text-xs font-medium text-ink-soft">{dt}</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">{dd}</dd>
            </div>
          ))}
        </dl>
        {r.paidTestCount > 0 && (
          <p className="mt-2 text-xs font-medium text-marigold">
            {r.paidTestCount} test payment{r.paidTestCount === 1 ? "" : "s"} in this period — not counted as money received.
          </p>
        )}
        {r.orders.length ? (
          <ul className="mt-2 divide-y divide-line">
            {r.orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm first:pt-2 last:pb-0">
                <span className="font-medium">{o.itemName}</span>
                <Badge tone={o.status === "PAID" ? "active" : o.status === "PENDING_PAYMENT" ? "pending" : "expired"}>
                  {label(ORDER_LABEL, o.status)}
                </Badge>
                {o.testMode && <span className="text-xs font-medium text-marigold">test payment</span>}
                <span className="text-xs text-ink-faint tabular-nums">{fmtIstDateTime(o.createdAt)}</span>
                {o.invoice && <span className="font-mono text-xs text-ink-soft">Invoice {o.invoice.number}</span>}
                <span className="ml-auto font-semibold tabular-nums">{rupees(o.amountPaise)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">No orders in this period.</p>
        )}
      </section>

      <section id="work" aria-label="Work done" className="panel mt-4 scroll-mt-24 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-semibold tracking-tight">Work done for you</h2>
          <MetaLabel as="p" className="text-ink-faint">
            {r.workApproved} approved · {r.workInProgress} in progress
          </MetaLabel>
        </div>
        {r.waitingNow > 0 && (
          <p className="mt-2 text-sm font-medium text-marigold">
            {r.waitingNow} item{r.waitingNow === 1 ? " is" : "s are"} waiting for your approval — open the service below to review.
          </p>
        )}
        {r.deliverables.length ? (
          <ul className="mt-2 divide-y divide-line">
            {r.deliverables.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm first:pt-2 last:pb-0">
                <Link href={`/dashboard/service/${d.service}`} className="font-medium text-accent-deep tap-inline underline-offset-2 hover:underline">
                  {d.title}
                </Link>
                <Badge tone={d.status === "WAITING_APPROVAL" ? "pending" : d.status === "APPROVED" || d.status === "DELIVERED" ? "active" : "neutral"}>
                  {label(DELIVERABLE_LABEL, d.status)}
                </Badge>
                <span className="text-xs text-ink-faint tabular-nums">{fmtIstDateTime(d.createdAt)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            No work recorded in this period. When our team records a deliverable for your service, it appears here.
          </p>
        )}
      </section>

      <section aria-label="Your services" className="panel mt-4 p-4">
        <h2 className="text-[15px] font-semibold tracking-tight">Your services in this period</h2>
        <ul className="mt-2 divide-y divide-line">
          {r.services.map((s) => (
            <li key={s.slug} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm first:pt-2 last:pb-0">
              <Link
                href={s.slug === "website" ? "/dashboard/builder" : `/dashboard/service/${s.slug}`}
                className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline"
              >
                {s.label}
              </Link>
              {s.active ? (
                <Badge tone="active">Active</Badge>
              ) : s.state === "pending-payment" ? (
                <Badge tone="pending">Pending payment</Badge>
              ) : s.state === "expired" ? (
                <Badge tone="expired">Expired</Badge>
              ) : s.state === "cancelled" ? (
                <Badge>Cancelled</Badge>
              ) : (
                <Badge>Not purchased</Badge>
              )}
              <span className="text-ink-soft tabular-nums">
                {s.workRecorded} work item{s.workRecorded === 1 ? "" : "s"}
                {s.workWaiting ? ` · ${s.workWaiting} waiting approval` : ""}
                {s.taskStatus ? ` · Team: ${label(TASK_LABEL, s.taskStatus)}` : ""}
                {s.renewsAt ? ` · Renews ${fmtIstDate(s.renewsAt)}` : ""}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Recent activity" className="panel mt-4 p-4">
        <h2 className="text-[15px] font-semibold tracking-tight">Activity</h2>
        {r.activity.length ? (
          <ul className="mt-2 divide-y divide-line">
            {r.activity.map((a, i) => (
              <li key={`${a.at.getTime()}-${i}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2.5 text-sm first:pt-1 last:pb-0">
                <MetaLabel className="w-16 shrink-0 text-ink-faint">{a.kind}</MetaLabel>
                <Link href={a.href} className="min-w-0 font-medium text-accent-deep tap-inline underline-offset-2 hover:underline">
                  {a.text}
                </Link>
                <span className="ml-auto text-xs text-ink-faint tabular-nums">{fmtIstDateTime(a.at)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">No activity recorded in this period.</p>
        )}
        <p className="mt-3 border-t border-line pt-3 text-xs leading-relaxed text-ink-faint">
          This report counts only records in your account, by the date each record was created (India time).
          Website visitors, ad spend and social reach are not shown — those are added only when they can be
          measured for real, never estimated. Support in this period: {r.tickets.length} ticket
          {r.tickets.length === 1 ? "" : "s"} opened, {r.teamReplies} team repl{r.teamReplies === 1 ? "y" : "ies"}.
        </p>
        <Link href="/dashboard" className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-3`}>
          Back to overview <ArrowRight size={14} aria-hidden />
        </Link>
      </section>
    </div>
  );
}

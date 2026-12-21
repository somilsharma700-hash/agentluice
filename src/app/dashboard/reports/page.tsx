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
  const range: ReportRange = sp.range === "daily" ? "daily" : sp.range === "weekly" ? "weekly" : "monthly";
  const r = await getClientReport(user.id, range);
  const periodLabel =
    range === "daily"
      ? `Today · ${fmtIstDate(r.period.start)}`
      : `Last ${range === "weekly" ? 7 : 30} days · ${fmtIstDate(r.period.start)} – ${fmtIstDate(new Date(r.period.end.getTime() - 1))}`;
  const vsLabel = range === "daily" ? "vs yesterday" : range === "weekly" ? "vs previous 7 days" : "vs previous 30 days";
  const delta = (now: number, prev: number) =>
    now === 0 && prev === 0 ? "none yet" : now === prev ? `same ${vsLabel}` : `${now > prev ? "+" : ""}${now - prev} ${vsLabel}`;
  const periodEmpty = r.leadsTotal + r.orders.length + r.deliverables.length + r.paidRealCount + r.paidTestCount === 0;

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

  const bucketTotals = r.buckets.reduce(
    (a, b) => ({ leads: a.leads + b.leads, orders: a.orders + b.orders, work: a.work + b.work }),
    { leads: 0, orders: 0, work: 0 },
  );
  const chartEmpty = bucketTotals.leads + bucketTotals.orders + bucketTotals.work === 0;
  // Non-purchased services with no work are noise rows ("0 work
  // items" x5, M4 critic P2): they collapse behind one expand.
  // Anything purchased/pending/expired/cancelled, or with work
  // recorded, always shows. Presentation only — counts unchanged.
  const shownServices = r.services.filter((s) => s.state !== "none" || s.workRecorded > 0);
  const hiddenServices = r.services.filter((s) => s.state === "none" && s.workRecorded === 0);
  const serviceName = (s: (typeof r.services)[number]) =>
    s.slug === "geo" ? "Google & AI listing (GEO)" : s.slug === "website" ? "Website" : s.label;
  const chartMax = Math.max(1, ...r.buckets.map((x) => x.leads + x.orders + x.work));

  return (
    <div className="rise">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div>
          <h1 className="display-md">Your report</h1>
          <p className="mt-0.5 text-note text-ink-soft">
            Your leads, orders, payment and work — from your own account records.
          </p>
        </div>
        <div className="flex gap-1 rounded-xl border border-line bg-surface p-1" role="group" aria-label="Report period">
          {(["daily", "weekly", "monthly"] as const).map((x) => (
            <Link
              key={x}
              href={`/dashboard/reports?range=${x}`}
              aria-current={range === x ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-lg px-4 text-note font-semibold ${
                range === x ? "bg-accent-soft text-accent-deep" : "text-ink-soft hover:text-ink"
              }`}
            >
              {x === "daily" ? "Today" : x === "weekly" ? "Last 7 days" : "Last 30 days"}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-note font-medium tabular-nums">{periodLabel}</p>
        {!periodEmpty && (
          <a href={`/dashboard/reports/export?range=${range}`} className="inline-flex min-h-11 items-center rounded-lg border border-line-strong px-3 text-note font-semibold text-accent-deep">
            Download CSV
          </a>
        )}
      </div>

      {periodEmpty && r.activity.length === 0 && (
        <p className="panel mt-3 px-4 py-3 text-note leading-relaxed text-ink-soft">
          <span className="font-semibold text-ink">Nothing recorded in this period yet.</span>{" "}
          No leads, orders, payment or work — each section below says so plainly, and fills in
          here as they happen. Nothing is estimated.
        </p>
      )}

      <section aria-label="Report summary" className="panel mt-3 overflow-hidden">
        <dl className="grid grid-cols-2 divide-line max-lg:[&>*:nth-child(odd)]:border-r lg:grid-cols-4 lg:divide-x">
          {summary.map(([dt, dd, note, href], i) => (
            <div key={dt} className={`px-4 py-3.5 ${i >= 2 ? "border-t border-line lg:border-t-0" : ""}`}>
              <dt className="text-xs font-medium text-ink-soft">
                <a href={href} className="tap-inline underline-offset-2 hover:text-accent-deep hover:underline" aria-label={`${dt}: ${dd}. See the records behind this number`}>{dt}</a>
              </dt>
              <dd className="mt-1 display-md leading-none font-semibold tracking-tight tabular-nums">{dd}</dd>
              <dd className="mt-1 text-micro font-medium text-ink-faint">{note}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-4 py-2.5 text-xs text-ink-soft tabular-nums">
          {/* Waiting-approval and pending-payment live in their own
              sections below — not repeated here (M4 critic P2). */}
          <span>{r.activeServices} active service{r.activeServices === 1 ? "" : "s"}</span>
          <span>{r.openTickets} open support ticket{r.openTickets === 1 ? "" : "s"}</span>
          <span>{r.sitesPublished} website{r.sitesPublished === 1 ? "" : "s"} published</span>
        </div>
      </section>


      {range !== "daily" && (
        <section aria-label="Day by day" className="panel mt-4 p-4">
          <h2 className="text-body font-semibold tracking-tight">Day by day</h2>
          <p className="mt-1 text-note text-ink-soft">Leads, orders and work recorded each day (India time). The totals above are the sum of these days.</p>
          {chartEmpty ? (
            <p className="mt-2 text-note leading-relaxed text-ink-soft">
              No leads, orders or work recorded on these days yet. When they happen, each day shows here as a bar.
            </p>
          ) : (
            <>
              <p className="mt-2 text-right text-micro text-ink-faint tabular-nums">Tallest day = {chartMax}</p>
              <div className="mt-3 flex items-end gap-1" role="img" aria-label={r.buckets.map((b) => `${fmtIstDate(b.day)}: ${b.leads} leads, ${b.orders} orders, ${b.work} work`).join("; ")}>
                {r.buckets.map((b, bi) => {
                  const h = (n: number) => `${Math.max(n ? 6 : 0, Math.round((n / chartMax) * 72))}px`;
                  const dayTotal = b.leads + b.orders + b.work;
                  return (
                    <div key={b.day.getTime()} className="flex min-w-0 flex-1 flex-col items-center gap-1" title={`${fmtIstDate(b.day)} · ${b.leads} leads · ${b.orders} orders · ${b.work} work`}>
                      <div className="flex h-[76px] w-full max-w-8 flex-col-reverse overflow-hidden rounded-t-lg border-b border-line-strong">
                        {dayTotal === 0
                          ? <div className="h-[3px] w-full bg-line" aria-hidden />
                          : <>
                              <div className="bg-accent" style={{ height: h(b.leads) }} />
                              <div className="bg-success" style={{ height: h(b.orders) }} />
                              <div className="bg-line-strong" style={{ height: h(b.work) }} />
                            </>}
                      </div>
                      <span className={`text-micro text-ink-faint tabular-nums ${bi % 5 === 0 || bi === r.buckets.length - 1 ? "" : "max-sm:invisible"}`}>{b.day.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric" })}</span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft tabular-nums">
                {/* Legend names the colours only; the totals are the
                    KPI strip above (stated in the intro line). */}
                <span><span aria-hidden className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-accent" />Leads</span>
                <span><span aria-hidden className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-success" />Orders</span>
                <span><span aria-hidden className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-line-strong" />Work recorded</span>
              </p>
              <details className="mt-1">
                <summary className="flex min-h-11 cursor-pointer items-center text-note font-semibold text-accent-deep">Chart numbers in text</summary>
                <ul className="divide-y divide-line text-note tabular-nums">
                  {r.buckets.map((b) => (
                    <li key={b.day.getTime()} className="flex flex-wrap gap-x-3 py-1.5">
                      <span className="font-medium">{fmtIstDate(b.day)}</span>
                      <span className="text-ink-soft">{b.leads} lead{b.leads === 1 ? "" : "s"} · {b.orders} order{b.orders === 1 ? "" : "s"} · {b.work} work</span>
                    </li>
                  ))}
                </ul>
              </details>
            </>
          )}
        </section>
      )}

      <section id="leads" aria-label="Leads" className="panel mt-4 scroll-mt-24 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-body font-semibold tracking-tight">Leads</h2>
          {(r.leadsNew > 0 || r.leadsTotal > r.leads.length) && (
            <MetaLabel as="p" className="text-ink-faint">
              {r.leadsNew > 0 ? `${r.leadsNew} new` : ""}{r.leadsNew > 0 && r.leadsTotal > r.leads.length ? " · " : ""}{r.leadsTotal > r.leads.length ? `showing latest ${r.leads.length} of ${r.leadsTotal}` : ""}
            </MetaLabel>
          )}
        </div>
        <p className="mt-1 text-note text-ink-soft">Enquiries visitors sent from your published website.</p>
        {r.leads.length ? (
          <ul className="mt-2 divide-y divide-line">
            {r.leads.map((l) => {
              const digits = l.phone.replace(/[^0-9]/g, "");
              return (
                <li key={l.id} className="py-3 text-note first:pt-2 last:pb-0">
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
          <p className="mt-2 text-note leading-relaxed text-ink-soft">
            No leads in this period. When a visitor sends an enquiry from your published website, it appears here with their number.
          </p>
        )}
      </section>

      <section id="orders" aria-label="Orders and payment" className="panel mt-4 scroll-mt-24 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-body font-semibold tracking-tight">Orders &amp; payment</h2>
          <Link href="/dashboard/orders" className="text-note font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">
            All orders &amp; invoices
          </Link>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-note">
          {[
            ["Pending payment", r.pendingCount ? `${r.pendingCount} · ${rupees(r.pendingPaise)}` : "None"],
            ["Refunded", r.refundedPaise ? rupees(r.refundedPaise) : "None"],
          ].map(([dt, dd]) => (
            <div key={dt} className="rounded-xl bg-paper-deep px-3 py-2.5">
              <dt className="text-xs font-medium text-ink-soft">{dt}</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">{dd}</dd>
            </div>
          ))}
        </dl>
        {r.paidTestCount > 0 && (
          <p className="mt-2 text-xs font-medium text-warn">
            {r.paidTestCount} test payment{r.paidTestCount === 1 ? "" : "s"} in this period — not counted as money received.
          </p>
        )}
        {r.orders.length ? (
          <ul className="mt-2 divide-y divide-line">
            {r.orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-note first:pt-2 last:pb-0">
                <span className="font-medium">{o.itemName}</span>
                <Badge tone={o.status === "PAID" ? "active" : o.status === "PENDING_PAYMENT" ? "pending" : "expired"}>
                  {label(ORDER_LABEL, o.status)}
                </Badge>
                {o.testMode && <span className="text-xs font-medium text-warn">test payment</span>}
                <span className="text-xs text-ink-faint tabular-nums">{fmtIstDateTime(o.createdAt)}</span>
                {o.invoice && <span className="font-mono text-xs text-ink-soft">Invoice {o.invoice.number}</span>}
                <span className="ml-auto font-semibold tabular-nums">{rupees(o.amountPaise)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-note leading-relaxed text-ink-soft">No orders in this period.</p>
        )}
      </section>

      <section id="work" aria-label="Work done" className="panel mt-4 scroll-mt-24 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-body font-semibold tracking-tight">Work done for you</h2>
          <MetaLabel as="p" className="text-ink-faint">
            {r.workApproved} approved · {r.workInProgress} in progress
          </MetaLabel>
        </div>
        {r.waitingNow > 0 && (
          <p className="mt-2 text-note font-medium text-warn">
            {r.waitingNow} item{r.waitingNow === 1 ? " is" : "s are"} waiting for your approval — open the service below to review.
          </p>
        )}
        {r.deliverables.length ? (
          <ul className="mt-2 divide-y divide-line">
            {r.deliverables.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-note first:pt-2 last:pb-0">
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
          <p className="mt-2 text-note leading-relaxed text-ink-soft">
            No work recorded in this period. When our team records a deliverable for your service, it appears here.
          </p>
        )}
      </section>

      <section aria-label="Your services" className="panel mt-4 p-4">
        <h2 className="text-body font-semibold tracking-tight">Your services in this period</h2>
        {shownServices.length ? (
          <ul className="mt-2 divide-y divide-line">
            {shownServices.map((s) => (
              <li key={s.slug} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-note first:pt-2 last:pb-0">
                <Link
                  href={s.slug === "website" ? "/dashboard/builder" : `/dashboard/service/${s.slug}`}
                  className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline"
                >
                  {serviceName(s)}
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
        ) : (
          <p className="mt-2 text-note leading-relaxed text-ink-soft">
            No service purchased yet, so there is no per-service work to show.
          </p>
        )}
        {shownServices.length > 0 && hiddenServices.length > 0 && (
          <details className="mt-1">
            <summary className="flex min-h-11 cursor-pointer items-center text-note font-semibold text-accent-deep">
              Not purchased ({hiddenServices.length}) — no work recorded
            </summary>
            <ul className="divide-y divide-line">
              {hiddenServices.map((s) => (
                <li key={s.slug} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-note">
                  <Link
                    href={s.slug === "website" ? "/dashboard/builder" : `/dashboard/service/${s.slug}`}
                    className="font-medium text-accent-deep tap-inline underline-offset-2 hover:underline"
                  >
                    {serviceName(s)}
                  </Link>
                  <Badge>Not purchased</Badge>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <section aria-label="Recent activity" className="panel mt-4 p-4">
        <h2 className="text-body font-semibold tracking-tight">Activity</h2>
        {r.activity.length ? (
          <details className="mt-1">
            {/* Same leads/orders/work as the sections above, newest
                first — collapsed so the page does not list every
                record twice (M4 critic P2). Support items appear
                only here, inside the same timeline. */}
            <summary className="flex min-h-11 cursor-pointer items-center text-note font-semibold text-accent-deep">
              Timeline ({r.activity.length}) — same records as above, newest first
            </summary>
          <ul className="divide-y divide-line">
            {r.activity.map((a, i) => (
              <li key={`${a.at.getTime()}-${i}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2.5 text-note first:pt-1 last:pb-0">
                <MetaLabel className="w-16 shrink-0 text-ink-faint">{a.kind}</MetaLabel>
                <Link href={a.href} className="min-w-0 font-medium text-accent-deep tap-inline underline-offset-2 hover:underline">
                  {a.text}
                </Link>
                <span className="ml-auto text-xs text-ink-faint tabular-nums">{fmtIstDateTime(a.at)}</span>
              </li>
            ))}
          </ul>
          </details>
        ) : (
          <p className="mt-2 text-note leading-relaxed text-ink-soft">No activity recorded in this period.</p>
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

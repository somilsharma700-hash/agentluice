import Link from "next/link";
import { ArrowRight, Briefcase, IndianRupee, MessageCircle, Minus, Phone, ReceiptText, TrendingDown, TrendingUp, Users } from "lucide-react";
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
  const periodEmpty = r.leadsTotal + r.orders.length + r.deliverables.length + r.paidRealCount + r.paidTestCount + r.outcomes.callTaps + r.outcomes.whatsappTaps === 0;

  // KPI cards: icon + big number + delta pill. Delta direction is
  // real (now vs previous period); payment has no previous-period
  // amount in the report data, so it shows its paid-order count.
  const summary = [
    { label: "Leads", value: String(r.leadsTotal), note: delta(r.leadsTotal, r.leadsPrev), dir: Math.sign(r.leadsTotal - r.leadsPrev), href: "#leads", Icon: Users, chip: "bg-accent-soft text-accent-deep" },
    { label: "Orders", value: String(r.orders.length), note: delta(r.orders.length, r.ordersPrev), dir: Math.sign(r.orders.length - r.ordersPrev), href: "#orders", Icon: ReceiptText, chip: "bg-success-soft text-success" },
    {
      label: "Payment received",
      value: rupees(r.paidRealPaise),
      note: r.paidTestCount > 0
        ? ""
        : `${r.paidRealCount} paid order${r.paidRealCount === 1 ? "" : "s"}`,
      dir: 0, href: "#orders", Icon: IndianRupee, chip: "bg-navy text-white",
    },
    { label: "Work recorded", value: String(r.deliverables.length), note: delta(r.deliverables.length, r.deliverablesPrev), dir: Math.sign(r.deliverables.length - r.deliverablesPrev), href: "#work", Icon: Briefcase, chip: "bg-paper-deep text-ink-soft" },
  ];
  // Outcomes: what the website produced — Call taps, WhatsApp taps
  // and enquiries. Taps are button taps on the published website;
  // completed calls/chats happen outside AgentLuice and are not claimed.
  const outcomes = [
    { label: "Call taps", value: r.outcomes.callTaps, prev: r.outcomes.callTapsPrev, Icon: Phone, chip: "bg-accent-soft text-accent-deep" },
    { label: "WhatsApp taps", value: r.outcomes.whatsappTaps, prev: r.outcomes.whatsappTapsPrev, Icon: MessageCircle, chip: "bg-success-soft text-success" },
    { label: "Enquiries", value: r.leadsTotal, prev: r.leadsPrev, Icon: Users, chip: "bg-paper-deep text-ink-soft" },
  ];
  const maxServiceWork = Math.max(1, ...r.services.map((s) => s.workRecorded));
  const workTotal = r.deliverables.length;
  const workApprovedPct = workTotal ? Math.round((r.workApproved / workTotal) * 100) : 0;
  // One clear next action for empty states, from real account state.
  const emptyAction = r.activeServices > 0
    ? { href: "/dashboard/builder", label: "Open website builder" }
    : { href: "/plans", label: "See plans" };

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
            Your leads, orders, payments and work.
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
        <div className="panel mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5">
          <p className="min-w-0 flex-1 text-note text-ink-soft">
            <span className="font-semibold text-ink">Nothing recorded in this period yet.</span>{" "}
            Leads, orders, payment and work appear here as they happen.
          </p>
          <Link href={emptyAction.href} className={buttonVariants({ size: "sm" })}>
            {emptyAction.label} <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
      )}

      <section aria-label="Report summary" className="mt-3">
        <dl className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {summary.map(({ label: dt, value: dd, note, dir, href, Icon, chip }) => (
            <div key={dt} className="panel panel-hover px-4 py-3.5">
              <dt className="flex flex-col items-start gap-1.5 text-xs font-medium text-ink-soft sm:flex-row sm:items-center sm:gap-2">
                <span aria-hidden className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${chip}`}><Icon size={15} /></span>
                <a href={href} className="tap-inline underline-offset-2 hover:text-accent-deep hover:underline" aria-label={`${dt}: ${dd}. See the records behind this number`}>{dt}</a>
              </dt>
              <dd className="kpi-num mt-2">{dd}</dd>
              <dd className="mt-1.5">
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-micro font-semibold tabular-nums ${dir > 0 ? "bg-success-soft text-success" : dir < 0 ? "bg-danger-soft text-danger" : "bg-paper-deep text-ink-soft"}`}>
                  {dir > 0 ? <TrendingUp size={12} aria-hidden /> : dir < 0 ? <TrendingDown size={12} aria-hidden /> : <Minus size={12} aria-hidden />}
                  {note}
                </span>
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-2.5 flex flex-wrap gap-1.5 text-xs font-medium tabular-nums">
          {/* Waiting-approval and pending-payment live in their own
              sections below — not repeated here (M4 critic P2). */}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1"><span aria-hidden className={`h-1.5 w-1.5 rounded-full ${r.activeServices > 0 ? "bg-success" : "bg-line-strong"}`} />{r.activeServices} active service{r.activeServices === 1 ? "" : "s"}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1"><span aria-hidden className={`h-1.5 w-1.5 rounded-full ${r.openTickets > 0 ? "bg-warn" : "bg-line-strong"}`} />{r.openTickets} open support ticket{r.openTickets === 1 ? "" : "s"}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1"><span aria-hidden className={`h-1.5 w-1.5 rounded-full ${r.sitesPublished > 0 ? "bg-success" : "bg-line-strong"}`} />{r.sitesPublished} website{r.sitesPublished === 1 ? "" : "s"} published</span>
        </div>
      </section>


      <section aria-label="Outcomes from your website" className="panel mt-4 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-body font-semibold tracking-tight">Outcomes from your website</h2>
          <Link href="/dashboard/inbox" className="inline-flex min-h-11 items-center gap-1 text-note font-semibold text-accent-deep underline-offset-2 hover:underline">
            Open enquiry inbox <ArrowRight size={13} aria-hidden />
          </Link>
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-2.5">
          {outcomes.map(({ label: dt, value, prev, Icon, chip }) => (
            <div key={dt} className="rounded-xl bg-paper-deep px-3 py-3 sm:px-4">
              <dt className="flex flex-col items-start gap-1.5 text-xs font-medium text-ink-soft sm:flex-row sm:items-center sm:gap-2">
                <span aria-hidden className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${chip}`}><Icon size={15} /></span>
                <span className="min-w-0">{dt}</span>
              </dt>
              <dd className="kpi-num mt-2">{value}</dd>
              <dd className="mt-1.5">
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-micro font-semibold tabular-nums ${value > prev ? "bg-success-soft text-success" : value < prev ? "bg-danger-soft text-danger" : "bg-surface text-ink-soft"}`}>
                  {value > prev ? <TrendingUp size={12} aria-hidden /> : value < prev ? <TrendingDown size={12} aria-hidden /> : <Minus size={12} aria-hidden />}
                  {delta(value, prev)}
                </span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-note leading-relaxed text-ink-soft">
          {r.sitesPublished > 0
            ? "Call and WhatsApp taps are counted when a visitor taps those buttons on your published website. The call or chat itself happens on your phone, so it is never counted here."
            : "Publish your website and its Call and WhatsApp button taps will be counted here. Enquiries from the website form land in your inbox."}
        </p>
        {r.sitesPublished === 0 && (
          <Link href="/dashboard/builder" className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-2`}>
            Build my website
          </Link>
        )}
      </section>

      {range === "daily" && (
        <section aria-label="Today compared with yesterday" className="panel mt-4 p-4">
          <h2 className="text-body font-semibold tracking-tight">Today vs yesterday</h2>
          <ul className="mt-3 space-y-3">
            {([
              ["Leads", r.leadsTotal, r.leadsPrev, "bg-accent"],
              ["Orders", r.orders.length, r.ordersPrev, "bg-success"],
              ["Work recorded", r.deliverables.length, r.deliverablesPrev, "bg-line-strong"],
            ] as const).map(([label, now, prev, bar]) => {
              const max = Math.max(1, now, prev);
              return (
                <li key={label} className="grid grid-cols-[7.5rem_minmax(0,1fr)_auto] items-center gap-3 text-note">
                  <span className="font-medium">{label}</span>
                  <span className="space-y-1" role="img" aria-label={`${label}: ${now} today, ${prev} yesterday`}>
                    <span className="block h-2.5 overflow-hidden rounded-full bg-paper-deep"><span className={`block h-full rounded-full ${bar}`} style={{ width: `${Math.round((now / max) * 100)}%` }} /></span>
                    <span className="block h-1.5 overflow-hidden rounded-full bg-paper-deep"><span className="block h-full rounded-full bg-line-strong/60" style={{ width: `${Math.round((prev / max) * 100)}%` }} /></span>
                  </span>
                  <span className="font-semibold tabular-nums">{now} <span className="font-normal text-ink-faint">/ {prev} yesterday</span></span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {range !== "daily" && (
        <section aria-label="Day by day" className="panel mt-4 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-body font-semibold tracking-tight">Day by day</h2>
            <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-soft tabular-nums">
              <span><span aria-hidden className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-accent" />Leads {bucketTotals.leads}</span>
              <span><span aria-hidden className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-success" />Orders {bucketTotals.orders}</span>
              <span><span aria-hidden className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-line-strong" />Work {bucketTotals.work}</span>
            </p>
          </div>
          {chartEmpty ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="min-w-0 flex-1 text-note text-ink-soft">No leads, orders or work on these days yet — each day will show as a bar here.</p>
              <Link href={emptyAction.href} className={buttonVariants({ variant: "outline", size: "sm" })}>{emptyAction.label}</Link>
            </div>
          ) : (
            <>
              <div className="relative mt-3" role="img" aria-label={r.buckets.map((b) => `${fmtIstDate(b.day)}: ${b.leads} leads, ${b.orders} orders, ${b.work} work`).join("; ")}>
                {/* Gridlines at 1/3 and 2/3 of the tallest day. */}
                <span aria-hidden className="absolute inset-x-0 top-[38px] border-t border-dashed border-line" />
                <span aria-hidden className="absolute inset-x-0 top-[76px] border-t border-dashed border-line" />
                <span aria-hidden className="absolute top-0 right-0 text-micro text-ink-faint tabular-nums">{chartMax}</span>
                <div className="relative flex items-end gap-1">
                {r.buckets.map((b, bi) => {
                  const h = (n: number) => `${Math.max(n ? 7 : 0, Math.round((n / chartMax) * 112))}px`;
                  const dayTotal = b.leads + b.orders + b.work;
                  return (
                    <div key={b.day.getTime()} className="flex min-w-0 flex-1 flex-col items-center gap-1" title={`${fmtIstDate(b.day)} · ${b.leads} leads · ${b.orders} orders · ${b.work} work`}>
                      <span aria-hidden className={`text-micro font-semibold tabular-nums ${dayTotal === chartMax && dayTotal > 0 ? "text-ink" : "invisible"}`}>{dayTotal}</span>
                      <div className="flex h-[116px] w-full max-w-8 flex-col-reverse overflow-hidden rounded-t-lg border-b border-line-strong">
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
              </div>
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

      <section id="leads" aria-label="Leads" className="panel mt-4 scroll-mt-20 lg:scroll-mt-6 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-body font-semibold tracking-tight">Leads</h2>
          {(r.leadsNew > 0 || r.leadsTotal > r.leads.length) && (
            <MetaLabel as="p" className="text-ink-faint">
              {r.leadsNew > 0 ? `${r.leadsNew} new` : ""}{r.leadsNew > 0 && r.leadsTotal > r.leads.length ? " · " : ""}{r.leadsTotal > r.leads.length ? `showing latest ${r.leads.length} of ${r.leadsTotal}` : ""}
            </MetaLabel>
          )}
        </div>
        {r.leads.length ? (
          <ul className="mt-2 divide-y divide-line">
            {r.leads.map((l) => {
              const digits = l.phone.replace(/[^0-9]/g, "");
              return (
                <li key={l.id} className="py-3 text-note first:pt-2 last:pb-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent-deep">{l.name.trim().charAt(0).toUpperCase() || "?"}</span>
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
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="min-w-0 flex-1 text-note text-ink-soft">
              No leads in this period. {r.sitesPublished > 0 ? "Share your website link to get enquiries." : "Publish your website to start getting enquiries."}
            </p>
            <Link href={r.sitesPublished > 0 ? "/dashboard/domain" : "/dashboard/builder"} className={buttonVariants({ variant: "outline", size: "sm" })}>
              {r.sitesPublished > 0 ? "Get my website link" : "Build my website"}
            </Link>
          </div>
        )}
      </section>

      <section id="orders" aria-label="Orders and payment" className="panel mt-4 scroll-mt-20 lg:scroll-mt-6 p-4">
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
        {r.orders.length ? (
          <ul className="mt-2 divide-y divide-line">
            {r.orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-note first:pt-2 last:pb-0">
                <span className="font-medium">{o.itemName}</span>
                <Badge tone={o.status === "PAID" ? "active" : o.status === "PENDING_PAYMENT" ? "pending" : "expired"}>
                  {label(ORDER_LABEL, o.status)}
                </Badge>
                
                <span className="text-xs text-ink-faint tabular-nums">{fmtIstDateTime(o.createdAt)}</span>
                {o.invoice && <span className="font-mono text-xs text-ink-soft">Invoice {o.invoice.number}</span>}
                <span className="ml-auto font-semibold tabular-nums">{rupees(o.amountPaise)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="min-w-0 flex-1 text-note text-ink-soft">No orders in this period.</p>
            <Link href="/plans" className={buttonVariants({ variant: "outline", size: "sm" })}>See plans</Link>
          </div>
        )}
      </section>

      <section id="work" aria-label="Work done" className="panel mt-4 scroll-mt-20 lg:scroll-mt-6 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-body font-semibold tracking-tight">Work done for you</h2>
          <MetaLabel as="p" className="text-ink-faint">
            {r.workApproved} approved · {r.workInProgress} in progress
          </MetaLabel>
        </div>
        {workTotal > 0 && (
          <div className="mt-3">
            <div className="flex items-baseline justify-between gap-2 text-xs text-ink-soft tabular-nums">
              <span>{r.workApproved} of {workTotal} approved</span>
              <span className="font-semibold text-ink">{workApprovedPct}%</span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-paper-deep" role="progressbar" aria-valuenow={workApprovedPct} aria-valuemin={0} aria-valuemax={100} aria-label="Work approved">
              <div className="h-full rounded-full bg-success transition-[width]" style={{ width: `${workApprovedPct}%` }} />
            </div>
          </div>
        )}
        {r.waitingNow > 0 && (
          <p className="mt-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-warn-soft px-2.5 py-1 text-xs font-semibold text-warn">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-warn" />
              {r.waitingNow} waiting for your approval — open the item below
            </span>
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
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="min-w-0 flex-1 text-note text-ink-soft">No work recorded in this period.</p>
            <Link href={r.activeServices > 0 ? "/dashboard/support" : "/plans"} className={buttonVariants({ variant: "outline", size: "sm" })}>
              {r.activeServices > 0 ? "Message our team" : "See plans"}
            </Link>
          </div>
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
                <span aria-hidden className="ml-auto h-2 w-24 shrink-0 overflow-hidden rounded-full bg-paper-deep max-sm:w-full">
                  <span className={`block h-full rounded-full ${s.active ? "bg-accent" : "bg-line-strong"}`} style={{ width: `${Math.round((s.workRecorded / maxServiceWork) * 100)}%` }} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="min-w-0 flex-1 text-note text-ink-soft">No service purchased yet.</p>
            <Link href="/plans" className={buttonVariants({ variant: "outline", size: "sm" })}>See plans</Link>
          </div>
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
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="min-w-0 flex-1 text-note leading-relaxed text-ink-soft">No activity recorded in this period.</p>
            <Link href={emptyAction.href} className={buttonVariants({ variant: "outline", size: "sm" })}>{emptyAction.label}</Link>
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3 text-xs font-medium tabular-nums">
          <span className="inline-flex items-center rounded-full bg-paper-deep px-2.5 py-1">{r.tickets.length} support ticket{r.tickets.length === 1 ? "" : "s"} opened</span>
          <span className="inline-flex items-center rounded-full bg-paper-deep px-2.5 py-1">{r.teamReplies} team repl{r.teamReplies === 1 ? "y" : "ies"}</span>
          <span className="text-ink-faint">Your account records only (India time) — visitors and ad spend are never estimated.</span>
        </div>
        <Link href="/dashboard" className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-3`}>
          Back to overview <ArrowRight size={14} aria-hidden />
        </Link>
      </section>
    </div>
  );
}

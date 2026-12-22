import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Check, ChevronRight, Globe, MessageCircle, Share2, Megaphone, Sparkles, Link2, LifeBuoy, CalendarDays } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { SERVICE_SIDEBAR, rupees } from "@/lib/catalog";
import { isActive, inGrace, subState, label, ORDER_LABEL, DOMAIN_LABEL, TASK_LABEL, fmtDate } from "@/lib/status";
import { Badge, Notice, buttonVariants, MetaLabel } from "@/components/ui";
import { reportPeriod, istDayStart, fmtIstDate } from "@/lib/report-period";
import { renewalWarning } from "@/lib/workflow";
export const metadata = { title: "Dashboard — AgentLuice" };
export const dynamic = "force-dynamic";
// One icon per service; GEO/AI is AI-answer visibility, so Sparkles —
// not a template/layout glyph.
const SERVICE_ICON: Record<string, typeof Globe> = {
  website: Globe, whatsapp: MessageCircle, social: Share2, ads: Megaphone, geo: Sparkles,
};
// Reference arrangement (user photo 2026-12-21): Website, WhatsApp,
// Social Media, Ads, GEO / AI — placement only, own blue/white colours.
const SERVICE_ORDER = ["website", "whatsapp", "social", "ads", "geo"];
const ORDERED_SERVICES = SERVICE_ORDER
  .map((slug) => SERVICE_SIDEBAR.find((s) => s.slug === slug))
  .filter((s): s is (typeof SERVICE_SIDEBAR)[number] => Boolean(s));

// Plain explain-before-checkout copy for services not bought yet:
// what it does, and what happens after buying — stated before the
// checkout door, no sales language. Timings match catalogue.
const SERVICE_EXPLAIN: Record<string, { does: string; after: string }> = {
  website: { does: "Your business website, built from a template with your details, services and photos.", after: "After buying, the builder opens in this dashboard: pick a template, add your details, then publish. Domain setup also stays here." },
  whatsapp: { does: "Bookings and enquiries on your WhatsApp number, with quick replies set up for you.", after: "After buying, we ask for your number details and set it up within 2 business days. Progress shows on its service page here." },
  geo: { does: "Your name, address, phone and services kept correct on Google and in AI answers. No ranking result is promised.", after: "After buying, we audit how your business appears and correct it — first audit within 5 business days, status on its service page here." },
  ads: { does: "A local ad campaign on Meta or Google, set up and watched by our team.", after: "After buying, we agree the audience and budget with you. Ad spend is paid to the platform separately — you set the budget." },
  social: { does: "12 posts and 4 reels a month for Instagram and Facebook, from photos or clips you share.", after: "After buying, we plan the first posts with you. Nothing is published without your approval." },
};
// Plain-first display names; catalogue labels stay the data truth.
const displayLabel = (slug: string, label: string) =>
  slug === "website" ? "Website" : slug === "geo" ? "Google & AI listing (GEO)" : label;
export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  // Calendar month in IST (not server UTC): 1st of the IST month, 00:00 IST.
  const istParts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const istYear = Number(istParts.find((x) => x.type === "year")?.value);
  const istMonth = Number(istParts.find((x) => x.type === "month")?.value);
  const monthStart = new Date(Date.UTC(istYear, istMonth - 1, 1) - 5.5 * 60 * 60 * 1000);
  const monthP = reportPeriod("monthly"); // rolling last 30 days (IST)
  const leadWhere = { userId: user.id, source: "Published website" };
  const [subs, domains, sites, orders, tasks, plans, deliverables, tickets, paidOrders,
    leads30, orders30, work30Rows] = await Promise.all([
    db.subscription.findMany({ where: { userId: user.id }, include: { plan: true } }),
    db.domain.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    db.site.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" }, include: { template: { select: { name: true } } } }),
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5, include: { invoice: true } }),
    db.serviceTask.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } }),
    db.plan.findMany({ where: { active: true }, select: { slug: true, monthlyPaise: true, yearlyPaise: true } }),
    db.serviceDeliverable.findMany({ where: { userId: user.id, createdAt: { gte: monthStart } } }),
    db.supportTicket.count({ where: { userId: user.id, status: { not: "RESOLVED" } } }),
    db.order.findMany({ where: { userId: user.id, status: "PAID", createdAt: { gte: monthStart } }, select: { amountPaise: true, testMode: true } }),
    db.lead.count({ where: { ...leadWhere, createdAt: { gte: monthP.start, lt: monthP.end } } }),
    db.order.count({ where: { userId: user.id, createdAt: { gte: monthP.start, lt: monthP.end } } }),
    db.serviceDeliverable.findMany({ where: { userId: user.id, createdAt: { gte: monthP.start, lt: monthP.end } }, select: { service: true } }),
  ]);
  const bySlug = new Map(subs.map((s) => [s.plan.slug, s]));
  const price = new Map(plans.map((p) => [p.slug, p]));
  const activeSubs = subs.filter((s) => isActive(s));
  const activeCount = activeSubs.length;
  // Money honesty (same rule as admin): test payments activate a
  // service but are not money paid — never count them as paid.
  const paidThisMonth = paidOrders.filter((o) => !o.testMode).reduce((a, o) => a + o.amountPaise, 0);
  const testPaidThisMonth = paidOrders.filter((o) => o.testMode).length;
  const purchasedSlugs = new Set(subs.filter((s) => isActive(s) || inGrace(s)).map((s) => s.plan.slug));
  const work30 = work30Rows.filter((d) => purchasedSlugs.has(d.service)).length;
  const deliverablesPurchased = deliverables.filter((d) => purchasedSlugs.has(d.service));
  const waiting = deliverablesPurchased.filter((d) => d.status === "WAITING_APPROVAL");
  const waitingApproval = waiting.length;
  const firstWaiting = waiting[0];
  const steps = [
    { done: activeCount > 0, label: "Choose a plan (monthly or yearly)", href: "/plans" },
    { done: sites.length > 0, label: "Choose a template and build your website", href: "/dashboard/builder" },
    { done: domains.length > 0 || sites.some((s) => s.status === "PUBLISHED"), label: "Set up your website address or domain", href: "/dashboard/domain" },
    { done: sites.some((s) => s.status === "PUBLISHED"), label: "Publish and go live", href: sites[0] ? `/dashboard/builder/${sites[0].id}` : "/dashboard/builder" },
  ];
  const stepsDone = steps.filter((x) => x.done).length;
  const setupPct = Math.round((stepsDone / steps.length) * 100);
  const nextStep = steps.find((x) => !x.done);
  // The register's next entry: the one real thing waiting on the
  // owner, in priority order. Every row links to where it is done.
  // Built from parts with explicit spaces: the single-string en-IN
  // format rendered as "21December" in the date pill (M3 QA).
  const todayParts = Object.fromEntries(
    new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })
      .formatToParts(new Date()).map((p) => [p.type, p.value]),
  );
  const today = `${todayParts.weekday}, ${todayParts.day} ${todayParts.month}`;
  const pendingPayment = SERVICE_SIDEBAR.find((s) => subState(bySlug.get(s.slug)) === "pending-payment");
  const graceService = SERVICE_SIDEBAR.find((s) => inGrace(bySlug.get(s.slug)));
  const graceSub = graceService ? bySlug.get(graceService.slug) : undefined;
  const expired = SERVICE_SIDEBAR.find((s) => subState(bySlug.get(s.slug)) === "expired");
  const draftSite = sites.find((s) => s.status !== "PUBLISHED");
  const liveSite = sites.find((s) => s.status === "PUBLISHED" && s.subdomain);
  const nextEntry: { text: string; href: string; action: string } =
    waitingApproval > 0
      ? { text: `${waitingApproval} deliverable${waitingApproval === 1 ? "" : "s"} waiting for your approval.`, href: firstWaiting ? `/dashboard/service/${firstWaiting.service}` : "#services", action: "Review and approve" }
      : graceService && graceSub?.graceUntil
        ? { text: `${displayLabel(graceService.slug, graceService.label)} period ended ${fmtDate(graceSub.currentPeriodEnd)} — your service stays on until ${fmtDate(graceSub.graceUntil)}. Renew before then to keep it live.`, href: `/checkout?plan=${graceService.slug}&billing=${graceSub.billing}`, action: "Renew now" }
        : pendingPayment
        ? { text: `${displayLabel(pendingPayment.slug, pendingPayment.label)} is awaiting payment.`, href: `/checkout?plan=${pendingPayment.slug}&billing=${bySlug.get(pendingPayment.slug)?.billing ?? "MONTHLY"}`, action: "Complete payment" }
        : tickets > 0
          ? { text: `${tickets} open support ${tickets === 1 ? "ticket" : "tickets"} to check.`, href: "/dashboard/support", action: "View support" }
          : expired
            ? { text: `${displayLabel(expired.slug, expired.label)} has expired — renew to restart it.`, href: `/checkout?plan=${expired.slug}&billing=${bySlug.get(expired.slug)?.billing ?? "MONTHLY"}`, action: "Renew" }
            : activeCount === 0
              ? { text: "No service bought yet — start with one plan.", href: "/plans", action: "See plans" }
              : sites.length === 0
                ? { text: "Your plan is active — build your website first, the address comes at publish.", href: "/dashboard/builder", action: "Open builder" }
              : draftSite
                ? { text: `"${draftSite.name}" is still a draft.`, href: `/dashboard/builder/${draftSite.id}`, action: "Open builder" }
                : liveSite
                  ? { text: `"${liveSite.name}" is live at /site/${liveSite.subdomain}.`, href: `/site/${liveSite.subdomain}`, action: "View live website" }
                  : domains.length === 0
                  ? { text: "No website address set up yet — publish a website or set up a domain.", href: "/dashboard/domain", action: "Set up domain" }
                  : { text: "Everything is in order. Services below show what is Active.", href: "#services", action: "Your services" };
  const nextRenewal = activeSubs.length
    ? [...activeSubs].sort((a, b) => a.currentPeriodEnd.getTime() - b.currentPeriodEnd.getTime())[0]
    : undefined;
  // Renewal warning (7 days or grace): one row per service due, each
  // with a one-tap renew that opens checkout with plan + billing
  // preselected and the price on the button. Nothing is charged
  // until the client confirms at checkout.
  const renewalDue = activeSubs
    .map((sub) => ({ sub, warning: renewalWarning(sub) }))
    .filter((x): x is { sub: (typeof activeSubs)[number]; warning: NonNullable<ReturnType<typeof renewalWarning>> } => x.warning !== null)
    .sort((a, b) => a.sub.currentPeriodEnd.getTime() - b.sub.currentPeriodEnd.getTime());
  // B-03 declutter order: next step → purchased services → setup
  // checklist → upgrade (one price, on the button) → summaries.
  // Empty blocks are absent, not empty cards; one CTA per action
  // (no Quick Actions / profile / Grow duplicates of nav + tiles).
  const purchased = ORDERED_SERVICES.filter((s) => isActive(bySlug.get(s.slug)) || inGrace(bySlug.get(s.slug)));
  const upgradeable = ORDERED_SERVICES.filter((s) => !purchased.includes(s));
  const serviceCard = (s: (typeof ORDERED_SERVICES)[number]) => {
    const sub = bySlug.get(s.slug);
    const state = subState(sub);
    const task = tasks.find((t) => t.service === s.slug);
    const active = state === "active";
    const grace = inGrace(sub);
    const ServiceIcon = SERVICE_ICON[s.slug] ?? Globe;
    const badge = grace ? <Badge tone="pending">Active · renew soon</Badge>
      : active ? <Badge tone="active"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-success" />{s.slug === "website" && liveSite ? "Live" : "Active"}</Badge>
      : state === "expired" ? <Badge tone="expired">Expired</Badge>
      : state === "cancelled" ? <Badge>Cancelled</Badge>
      : state === "pending-payment" ? <Badge tone="pending">Pending payment</Badge>
      : <Badge>Not purchased</Badge>;
    const detail = grace && sub?.graceUntil
      ? `Ended ${fmtDate(sub.currentPeriodEnd)} · on until ${fmtDate(sub.graceUntil)}`
      : active && sub
        ? `Active until ${fmtDate(sub.currentPeriodEnd)}${sub.cancelAtPeriodEnd ? " · will not renew" : ""}${task && task.status !== "LIVE" ? ` · Team: ${label(TASK_LABEL, task.status)}` : task ? " · Live" : ""}`
        : state === "expired" && sub
          ? `Ended ${fmtDate(sub.currentPeriodEnd)} — renew to restart.`
          : state === "pending-payment"
            ? "Your order is awaiting payment."
            : price.has(s.slug)
              // One price per card (M4 critic P2): the amount lives
              // on the button below; here the other period is named
              // without a second amount — checkout has the toggle.
              ? `${state === "cancelled" ? "Cancelled" : "Not purchased yet"} · or ${sub?.billing === "YEARLY" ? "monthly" : "yearly"} — choose at checkout`
              : "Not purchased yet.";
    return (
      <section key={s.slug} aria-label={displayLabel(s.slug, s.label)}
        className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3.5 py-2.5 sm:flex-col sm:flex-nowrap sm:items-start sm:rounded-2xl sm:border sm:border-line sm:bg-surface sm:p-3.5 sm:shadow-card">
        <span aria-hidden className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${active || grace ? "bg-accent-soft text-accent-deep" : "bg-paper-deep text-ink-soft"}`}><ServiceIcon size={19} /></span>
        <div className="min-w-0 flex-1 sm:w-full">
          <h3 className="text-body font-semibold tracking-tight">{displayLabel(s.slug, s.label)}</h3>
          <p className="mt-0.5">{badge}</p>
          <p className="mt-1 text-xs leading-snug text-ink-soft tabular-nums">{detail}</p>
          {(active || grace) && sub && (() => {
            const daysLeft = Math.max(0, Math.round((istDayStart(sub.currentPeriodEnd).getTime() - istDayStart().getTime()) / 86400000));
            const periodDays = sub.billing === "YEARLY" ? 365 : 30;
            return (
              <span className="mt-2 block">
                <span className="block h-1.5 overflow-hidden rounded-full bg-paper-deep" role="progressbar" aria-valuenow={daysLeft} aria-valuemin={0} aria-valuemax={periodDays} aria-label={`${daysLeft} days left`}>
                  <span className={`block h-full rounded-full ${grace || daysLeft <= 14 ? "bg-warn" : "bg-accent"}`} style={{ width: `${Math.min(100, Math.round((daysLeft / periodDays) * 100))}%` }} />
                </span>
                <span className="mt-1 block text-micro font-medium text-ink-faint tabular-nums">{grace ? "Grace period — renew to keep it live" : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`}</span>
              </span>
            );
          })()}
          {!active && !grace && state !== "pending-payment" && (
            <details className="mt-0.5 text-xs">
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-accent-deep">What it does &amp; after buying</summary>
              <p className="leading-relaxed text-ink-soft">{SERVICE_EXPLAIN[s.slug]?.does} {SERVICE_EXPLAIN[s.slug]?.after} Nothing is charged until you confirm at checkout, and the invoice appears in Orders &amp; invoices.</p>
            </details>
          )}
        </div>
        {(grace || (active && sub && renewalWarning(sub))) && sub ? (
          <span className="flex shrink-0 flex-col gap-1.5 max-sm:basis-full sm:mt-auto sm:w-full">
            <Link href={`/checkout?plan=${s.slug}&billing=${sub.billing}`} className={buttonVariants({ size: "sm" })}>Renew now{price.has(s.slug) ? ` · ${sub.billing === "YEARLY" ? `${rupees(price.get(s.slug)!.yearlyPaise)}/year` : `${rupees(price.get(s.slug)!.monthlyPaise)}/month`}` : ""}</Link>
            <Link href={s.slug === "website" ? "/dashboard/builder" : `/dashboard/service/${s.slug}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Open</Link>
          </span>
        ) : active ? (
          <Link href={s.slug === "website" ? "/dashboard/builder" : `/dashboard/service/${s.slug}`}
            className={`${buttonVariants({ size: "sm" })} shrink-0 max-sm:basis-full sm:mt-auto sm:w-full`}>
            Open <ChevronRight size={15} aria-hidden />
          </Link>
        ) : (
          <Link href={`/checkout?plan=${s.slug}&billing=${sub?.billing ?? "MONTHLY"}`}
            className={`${buttonVariants({ variant: state === "pending-payment" ? "primary" : "outline", size: "sm" })} shrink-0 tabular-nums max-sm:basis-full sm:mt-auto sm:w-full`}>
            {state === "pending-payment" ? "Complete payment" : state === "expired" || state === "cancelled" ? "Renew" : "Upgrade"}{price.has(s.slug) ? ` · ${sub?.billing === "YEARLY" ? `${rupees(price.get(s.slug)!.yearlyPaise)}/year` : `${rupees(price.get(s.slug)!.monthlyPaise)}/month`}` : ""}
          </Link>
        )}
      </section>
    );
  };
  const summary = (title: string, meta: string, children: ReactNode) => (
    <details className="group panel mt-2 px-4">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 py-1 [&::-webkit-details-marker]:hidden">
        <span className="text-body font-semibold tracking-tight">{title}</span>
        <span className="min-w-0 truncate text-xs text-ink-soft tabular-nums">{meta}</span>
        <ChevronRight size={15} aria-hidden className="ml-auto shrink-0 text-ink-faint transition-transform group-open:rotate-90" />
      </summary>
      <div className="border-t border-line pb-3">{children}</div>
    </details>
  );
  return (
    <div className="rise">
      {/* Header + the one next step. */}
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        <div className="min-w-0">
          <h1 className="display-md">Welcome back, {user.name.split(" ")[0]}</h1>
          <p className="mt-0.5 text-note text-ink-soft tabular-nums">
            {activeCount > 0
              ? <>{activeCount} of {SERVICE_SIDEBAR.length} services active{nextRenewal ? <> · next renewal {fmtIstDate(nextRenewal.currentPeriodEnd)}{nextRenewal.cancelAtPeriodEnd ? " (ends, will not renew)" : ""}</> : ""} · <Link href="/dashboard/billing" className="font-semibold text-accent-deep underline-offset-2 hover:underline">Manage subscription</Link></>
              : "No active plan yet — your services and setup are below."}
          </p>
        </div>
        {/* word-spacing: Inter renders "21 December" near-joined at this
            size (M3 QA read it as "21December") — widen the spaces. */}
        <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-accent-soft px-3 text-xs font-semibold text-accent-deep [word-spacing:.18em]"><CalendarDays size={13} aria-hidden />{today}</span>
      </div>
      {sp.error && <div className="mt-3"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-3"><Notice>{sp.notice}</Notice></div>}
      {/* The ONE next-step card: the single thing to do now, big and
          unmissable. Setup progress rides inside it as segments; the
          full checklist is behind an expand below. */}
      <section aria-label="Your next step" className="band-ink mt-3 rounded-3xl px-5 py-5 shadow-[0_20px_44px_-20px_rgba(15,23,42,.5)] sm:px-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="min-w-0 flex-1 basis-64">
            <MetaLabel style={{ color: "var(--color-accent-soft)" }}>Your next step</MetaLabel>
            <p className="mt-1.5 text-lg leading-snug font-semibold tracking-tight sm:text-xl" style={{ color: "var(--color-paper-band)" }}>{nextEntry.text}</p>
            {nextStep && (
              <div className="mt-3.5 flex items-center gap-3">
                <span className="flex gap-1.5" role="progressbar" aria-valuenow={setupPct} aria-valuemin={0} aria-valuemax={100} aria-label={`Setup ${setupPct}% done`}>
                  {steps.map((s) => (
                    <span key={s.label} aria-hidden className={`h-1.5 w-9 rounded-full ${s.done ? "bg-accent-border" : "bg-white/20"}`} />
                  ))}
                </span>
                <span className="text-xs font-medium text-paper-soft tabular-nums">Setup {stepsDone} of {steps.length} done</span>
              </div>
            )}
          </div>
          <Link href={nextEntry.href} className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-paper px-6 text-body font-semibold text-ink transition hover:bg-accent-soft max-sm:w-full max-sm:justify-center">
            {nextEntry.action} <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </section>

      {renewalDue.length > 0 && (
        <section aria-label="Renewal due" className="mt-3 rounded-2xl border border-warn/40 bg-warn-soft px-4 py-3">
          <h2 className="text-body font-semibold tracking-tight">Renewal due soon</h2>
          <ul className="mt-1.5 divide-y divide-warn/20">
            {renewalDue.map(({ sub, warning }) => (
              <li key={sub.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2">
                <p className="min-w-0 flex-1 basis-56 text-note">
                  <span className="font-semibold">{displayLabel(sub.plan.slug, sub.plan.name)}</span>{" "}
                  {warning.inGrace && sub.graceUntil
                    ? <>period ended {fmtDate(sub.currentPeriodEnd)} — service stays on until {fmtDate(sub.graceUntil)}.</>
                    : <>ends {fmtDate(sub.currentPeriodEnd)} · {warning.daysLeft} day{warning.daysLeft === 1 ? "" : "s"} left.</>}
                </p>
                <Link href={`/checkout?plan=${sub.plan.slug}&billing=${sub.billing}`}
                  className={buttonVariants({ size: "sm" })}>
                  Renew in one tap · {rupees(sub.billing === "YEARLY" ? sub.plan.yearlyPaise : sub.plan.monthlyPaise)}/{sub.billing === "YEARLY" ? "year" : "month"}
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-xs text-ink-soft">One tap opens checkout with your plan ready — nothing is charged until you confirm there.</p>
        </section>
      )}

      {/* Purchased services first. Absent entirely for a new client —
          the upgrade list below is their services section. */}
      {purchased.length > 0 && (
        <>
          <div id="services" className="mt-3 flex scroll-mt-20 lg:scroll-mt-6 items-baseline justify-between gap-3 px-1">
            <h2 className="text-body font-semibold tracking-tight">Your services</h2>
            <MetaLabel as="p" className="text-ink-faint">{activeCount} of {SERVICE_SIDEBAR.length} active</MetaLabel>
          </div>
          <div className="mt-2 divide-y divide-line rounded-2xl border border-line bg-surface shadow-card sm:grid sm:grid-cols-2 sm:gap-2 sm:divide-y-0 sm:border-0 sm:bg-transparent sm:shadow-none lg:grid-cols-3">
            {purchased.map(serviceCard)}
          </div>
        </>
      )}


      {/* Month-2 value loop: visible, never collapsed, for a returning
          client with an active plan. Last-30-day
          leads/orders/work, this calendar month's deliverables and
          payment, delivery status, renewal date/status per service.
          Absent for a new client (B-03 empty blocks stay absent). */}
      {activeCount > 0 && (
        <section aria-label="What your renewal keeps running" className="panel mt-3 p-3.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-body font-semibold tracking-tight">What your renewal keeps running</h2>
            <Link href="/dashboard/reports" className="inline-flex min-h-11 items-center gap-1 text-note font-semibold text-accent-deep underline-offset-2 hover:underline">
              View report <ArrowRight size={13} aria-hidden />
            </Link>
          </div>
          <dl className="mt-1 grid grid-cols-3 gap-2">
            {([["Leads · 30 days", leads30, "bg-accent"], ["Orders · 30 days", orders30, "bg-success"], ["Work updates · 30 days", work30, "bg-line-strong"]] as const).map(([dt, dd, bar]) => (
              <div key={dt} className="rounded-xl bg-paper-deep px-3 py-2.5">
                <dt className="text-micro font-medium text-ink-soft">{dt}</dt>
                <dd className="kpi-num mt-1">{dd}</dd>
                <dd aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface">
                  <span className={`block h-full rounded-full ${bar}`} style={{ width: `${Math.round((dd / Math.max(1, leads30, orders30, work30)) * 100)}%` }} />
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-2.5 flex flex-wrap gap-1.5 text-xs font-medium tabular-nums">
            {leads30 + orders30 + work30 === 0 && (
              <span className="inline-flex items-center rounded-full bg-paper-deep px-2.5 py-1">Nothing recorded in the last 30 days yet</span>
            )}
            <span className="inline-flex items-center rounded-full bg-paper-deep px-2.5 py-1">This month: {deliverablesPurchased.length} deliverable{deliverablesPurchased.length === 1 ? "" : "s"}</span>
            <span className="inline-flex items-center rounded-full bg-paper-deep px-2.5 py-1">{rupees(paidThisMonth)} paid this month</span>
            {waiting.length === 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 font-semibold text-success"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-success" />Nothing waiting for approval</span>
            )}
          </div>
          {waiting.length > 0 && (
            <ul className="mt-2 divide-y divide-line rounded-xl border border-line px-3">
              {waiting.map((d) => {
                const svc = SERVICE_SIDEBAR.find((x) => x.slug === d.service);
                return (
                  <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
                    <span className="min-w-0 flex-1 text-note">
                      <span className="font-semibold">{d.title}</span>{" "}
                      <span className="text-ink-soft">({svc ? displayLabel(svc.slug, svc.label) : d.service}) is waiting for your approval.</span>
                    </span>
                    <Link href={d.service === "website" ? "/dashboard/builder" : `/dashboard/service/${d.service}`} className={buttonVariants({ size: "sm" })}>Review</Link>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="divide-y divide-line">
            {activeSubs.map((sub) => {
              const days = Math.max(0, Math.round((istDayStart(sub.currentPeriodEnd).getTime() - istDayStart().getTime()) / 86400000));
              const mine = deliverables.filter((d) => d.service === sub.plan.slug);
              const approved = mine.filter((d) => d.status === "APPROVED" || d.status === "DELIVERED").length;
              const included = sub.plan.deliverables.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 4);
              const task = tasks.find((t) => t.service === sub.plan.slug);
              return (
                <div key={sub.id} className="py-2.5">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="text-note font-semibold">{displayLabel(sub.plan.slug, sub.plan.name)}</h3>
                    <span className="text-note font-semibold tabular-nums">{rupees(sub.billing === "YEARLY" ? sub.plan.yearlyPaise : sub.plan.monthlyPaise)}/{sub.billing === "YEARLY" ? "year" : "month"}</span>
                    <span className="text-xs text-ink-soft tabular-nums">{sub.cancelAtPeriodEnd ? `Ends ${fmtIstDate(sub.currentPeriodEnd)} (IST) · will not renew` : `Renews ${fmtIstDate(sub.currentPeriodEnd)} (IST) · ${days} day${days === 1 ? "" : "s"} left`}</span>
                    {task && <Badge tone={task.status === "LIVE" ? "active" : "pending"}>{label(TASK_LABEL, task.status)}</Badge>}
                    {days <= 14 && (
                      <Link href={`/checkout?plan=${sub.plan.slug}&billing=${sub.billing}`} className="ml-auto inline-flex min-h-11 items-center text-note font-semibold text-accent-deep underline-offset-2 hover:underline">Renew early</Link>
                    )}
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-deep" role="progressbar"
                    aria-valuenow={days} aria-valuemin={0} aria-valuemax={sub.billing === "YEARLY" ? 365 : 30}
                    aria-label={`${days} days left in this period`}>
                    <div className={`h-full rounded-full ${days <= 14 ? "bg-warn" : "bg-accent"}`}
                      style={{ width: `${Math.min(100, Math.round((days / (sub.billing === "YEARLY" ? 365 : 30)) * 100))}%` }} />
                  </div>
                  <p className="mt-1.5 text-xs text-ink-faint tabular-nums">
                    {mine.length === 0
                      ? "No deliverables recorded yet this calendar month"
                      : `This calendar month: ${mine.length} deliverable${mine.length === 1 ? "" : "s"} recorded · ${approved} approved`}
                    {sub.plan.slug === "website" ? ` · ${sites.filter((x) => x.status === "PUBLISHED").length} website${sites.filter((x) => x.status === "PUBLISHED").length === 1 ? "" : "s"} published` : ""}
                  </p>
                  {included.length > 0 && (
                    <details className="text-note">
                      <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-accent-deep">What&apos;s included</summary>
                      <ul className="grid gap-1 pb-1 text-ink-soft sm:grid-cols-2">
                        {included.map((line) => <li key={line} className="flex gap-1.5"><Check size={14} aria-hidden className="mt-0.5 shrink-0 text-success" />{line}</li>)}
                      </ul>
                    </details>
                  )}
                </div>
              );
            })}
          </div>
          {tasks.length > 0 && (
            <Link href="/dashboard/progress" className="inline-flex min-h-11 items-center gap-1 text-note font-semibold text-accent-deep underline-offset-2 hover:underline">
              View all progress <ArrowRight size={13} aria-hidden />
            </Link>
          )}
        </section>
      )}

      {/* Setup checklist — detail behind an expand; progress itself
          is already visual in the next-step card above. */}
      {nextStep && (
        <details id="setup" className="group panel mt-2 scroll-mt-20 px-4 lg:scroll-mt-6">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 py-1 [&::-webkit-details-marker]:hidden">
            <span className="text-body font-semibold tracking-tight">Setup checklist</span>
            <span className="text-xs text-ink-soft tabular-nums">{stepsDone} of {steps.length} done</span>
            <ChevronRight size={15} aria-hidden className="ml-auto shrink-0 text-ink-faint transition-transform group-open:rotate-90" />
          </summary>
          <ol className="grid gap-x-4 border-t border-line py-2 sm:grid-cols-2">
            {steps.map((step, i) => (
              <li key={step.label}>
                <Link href={step.href} className="group/step flex min-h-11 items-center gap-2.5 rounded-lg px-1 text-note hover:bg-accent-soft">
                  {step.done
                    ? <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success"><Check size={12} className="text-white" aria-label="Done" /></span>
                    : <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line-strong font-mono text-micro text-ink-soft">{i + 1}</span>}
                  <span className={step.done ? "text-ink-soft line-through decoration-line-strong" : "font-medium group-hover/step:text-accent-deep"}>{step.label}</span>
                </Link>
              </li>
            ))}
          </ol>
        </details>
      )}

      {/* Upgrade: everything not purchased, price on the button.
          Absent when all services are active (no upsell card). */}
      {upgradeable.length > 0 && (
        <>
          <div {...(purchased.length === 0 ? { id: "services" } : {})} className="mt-3 flex scroll-mt-20 lg:scroll-mt-6 items-baseline justify-between gap-3 px-1">
            <h2 className="text-body font-semibold tracking-tight">{purchased.length > 0 ? "Add more services" : "Choose a service"}</h2>
            <MetaLabel as="p" className="text-ink-faint">{activeCount} of {SERVICE_SIDEBAR.length} active</MetaLabel>
          </div>
          <div className="mt-2 divide-y divide-line rounded-2xl border border-line bg-surface shadow-card sm:grid sm:grid-cols-2 sm:gap-2 sm:divide-y-0 sm:border-0 sm:bg-transparent sm:shadow-none lg:grid-cols-3">
            {upgradeable.map(serviceCard)}
          </div>
        </>
      )}

      {/* Everything else: collapsed one-line summaries, present only
          when they hold something real. */}
      {(sites.length > 0 || domains.length > 0) && summary(
        "Website & domain",
        liveSite ? `live at /site/${liveSite.subdomain}` : sites.length ? `${sites.length} website${sites.length === 1 ? "" : "s"}, not published yet` : "domain set up, no website yet",
        <>
          {sites.length > 0 && (
            <ul className="divide-y divide-line">
              {sites.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-2 py-2 text-note">
                  <Link href={`/dashboard/builder/${s.id}`} className="inline-flex min-h-11 items-center font-semibold text-accent-deep underline-offset-2 hover:underline">{s.name}</Link>
                  <Badge tone={s.status === "PUBLISHED" ? "active" : "neutral"}>{s.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
                  <span className="text-ink-soft">{s.template.name} template</span>
                  {s.status === "PUBLISHED" && s.subdomain && <Link href={`/site/${s.subdomain}`} className="ml-auto inline-flex min-h-11 items-center gap-1 font-medium text-accent-deep underline-offset-2 hover:underline">View live <ArrowUpRight size={13} aria-hidden /></Link>}
                </li>
              ))}
            </ul>
          )}
          {domains.length > 0 && (
            <ul className="space-y-1.5 pt-2">
              {domains.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-2 text-note">
                  <span className="font-mono text-xs font-medium">{d.kind === "SUBDOMAIN" ? `/site/${d.host.split(".")[0]}` : d.host}</span>
                  <Badge tone={d.status === "ACTIVE" ? "active" : "pending"}>{label(DOMAIN_LABEL, d.status)}</Badge>
                </li>
              ))}
            </ul>
          )}
          <Link href="/dashboard/domain" className="mt-1 inline-flex min-h-11 items-center gap-1 text-note font-semibold text-accent-deep underline-offset-2 hover:underline">
            <Link2 size={13} aria-hidden /> Manage domain
          </Link>
        </>,
      )}

      {orders.length > 0 && summary(
        "Orders & invoices",
        `${orders.length} recent`,
        <>
          <ul className="divide-y divide-line">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 py-2.5 text-note">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{o.itemName}</span>
                  <span className="block text-xs text-ink-faint tabular-nums">
                    {fmtDate(o.createdAt)}{o.invoice ? <> · <span className="font-mono">Invoice {o.invoice.number}</span></> : ""}
                  </span>
                </span>
                <Badge tone={o.status === "PAID" ? "active" : o.status === "PENDING_PAYMENT" ? "pending" : "expired"}>{label(ORDER_LABEL, o.status)}</Badge>
                
                <span className="ml-auto font-semibold tabular-nums">{rupees(o.amountPaise)}</span>
              </li>
            ))}
          </ul>
          <Link href="/dashboard/orders" className="inline-flex min-h-11 items-center gap-1 text-note font-semibold text-accent-deep underline-offset-2 hover:underline">
            View all orders &amp; invoices <ArrowRight size={13} aria-hidden />
          </Link>
        </>,
      )}

      {tickets > 0 && summary(
        "Support",
        `${tickets} open ticket${tickets === 1 ? "" : "s"}`,
        <>
          <p className="pt-2.5 text-note text-ink-soft">
            <strong className="text-ink tabular-nums">{tickets} open {tickets === 1 ? "ticket" : "tickets"}</strong> — replies are in Support.
          </p>
          <Link href="/dashboard/support" className={`${buttonVariants({ size: "sm" })} mt-2`}>
            <LifeBuoy size={14} aria-hidden /> View support
          </Link>
        </>,
      )}

    </div>
  );
}

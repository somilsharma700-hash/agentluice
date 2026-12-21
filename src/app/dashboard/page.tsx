import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, ChevronRight, Globe, MessageCircle, Share2, Megaphone, Sparkles, LayoutTemplate, Link2, ReceiptText, LifeBuoy, CalendarDays, Pencil, Rocket } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { SERVICE_SIDEBAR, rupees } from "@/lib/catalog";
import { isActive, inGrace, subState, label, ORDER_LABEL, DOMAIN_LABEL, TASK_LABEL, fmtDate } from "@/lib/status";
import { Badge, EmptyState, Notice, buttonVariants, MetaLabel } from "@/components/ui";
import { reportPeriod, istDayStart, fmtIstDate } from "@/lib/report-period";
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
export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  // Calendar month in IST (not server UTC): 1st of the IST month, 00:00 IST.
  const istParts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const istYear = Number(istParts.find((x) => x.type === "year")?.value);
  const istMonth = Number(istParts.find((x) => x.type === "month")?.value);
  const monthStart = new Date(Date.UTC(istYear, istMonth - 1, 1) - 5.5 * 60 * 60 * 1000);
  const dayP = reportPeriod("daily");
  const weekP = reportPeriod("weekly");
  const leadWhere = { userId: user.id, source: "Published website" };
  const [subs, domains, sites, orders, tasks, plans, deliverables, tickets, paidOrders,
    leadsToday, leadsWeek, ordersToday, ordersWeek, workToday, workWeek] = await Promise.all([
    db.subscription.findMany({ where: { userId: user.id }, include: { plan: true } }),
    db.domain.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    db.site.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" }, include: { template: { select: { name: true } } } }),
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5, include: { invoice: true } }),
    db.serviceTask.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } }),
    db.plan.findMany({ where: { active: true }, select: { slug: true, monthlyPaise: true, yearlyPaise: true } }),
    db.serviceDeliverable.findMany({ where: { userId: user.id, createdAt: { gte: monthStart } } }),
    db.supportTicket.count({ where: { userId: user.id, status: { not: "RESOLVED" } } }),
    db.order.findMany({ where: { userId: user.id, status: "PAID", createdAt: { gte: monthStart } }, select: { amountPaise: true, testMode: true } }),
    db.lead.count({ where: { ...leadWhere, createdAt: { gte: dayP.start, lt: dayP.end } } }),
    db.lead.count({ where: { ...leadWhere, createdAt: { gte: weekP.start, lt: weekP.end } } }),
    db.order.count({ where: { userId: user.id, createdAt: { gte: dayP.start, lt: dayP.end } } }),
    db.order.count({ where: { userId: user.id, createdAt: { gte: weekP.start, lt: weekP.end } } }),
    db.serviceDeliverable.count({ where: { userId: user.id, createdAt: { gte: dayP.start, lt: dayP.end } } }),
    db.serviceDeliverable.count({ where: { userId: user.id, createdAt: { gte: weekP.start, lt: weekP.end } } }),
  ]);
  const bySlug = new Map(subs.map((s) => [s.plan.slug, s]));
  const price = new Map(plans.map((p) => [p.slug, p]));
  const activeSubs = subs.filter((s) => isActive(s));
  const activeCount = activeSubs.length;
  // Money honesty (same rule as admin): test payments activate a
  // service but are not money paid — never count them as paid.
  const paidThisMonth = paidOrders.filter((o) => !o.testMode).reduce((a, o) => a + o.amountPaise, 0);
  const testPaidThisMonth = paidOrders.filter((o) => o.testMode).length;
  const waiting = deliverables.filter((d) => d.status === "WAITING_APPROVAL");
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
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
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
        ? { text: `${graceService.label} period ended ${fmtDate(graceSub.currentPeriodEnd)} — your service stays on until ${fmtDate(graceSub.graceUntil)}. Renew before then to keep it live.`, href: `/checkout?plan=${graceService.slug}&billing=${graceSub.billing}`, action: "Renew now" }
        : pendingPayment
        ? { text: `${pendingPayment.label} is awaiting payment.`, href: `/checkout?plan=${pendingPayment.slug}&billing=${bySlug.get(pendingPayment.slug)?.billing ?? "MONTHLY"}`, action: "Complete payment" }
        : tickets > 0
          ? { text: `${tickets} open support ${tickets === 1 ? "ticket" : "tickets"} to check.`, href: "/dashboard/support", action: "View support" }
          : expired
            ? { text: `${expired.label} has expired — renew to restart it.`, href: `/checkout?plan=${expired.slug}&billing=${bySlug.get(expired.slug)?.billing ?? "MONTHLY"}`, action: "Renew" }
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
  const initials = user.name.split(" ").map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
  const nextRenewal = activeSubs.length
    ? [...activeSubs].sort((a, b) => a.currentPeriodEnd.getTime() - b.currentPeriodEnd.getTime())[0]
    : undefined;
  const notPurchased = ORDERED_SERVICES.filter((s) => !isActive(bySlug.get(s.slug)) && !inGrace(bySlug.get(s.slug)));
  // Setup ring geometry (real % only).
  const ringC = 2 * Math.PI * 30;
  return (
    <div className="rise">
      {/* 1) Welcome back (reference top) + slim next-step banner. */}
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        <div>
          <h1 className="display-md">Welcome back, {user.name.split(" ")[0]}</h1>
          <p className="mt-0.5 text-[13px] text-ink-soft">Manage your services, website, orders and growth — all in one place.</p>
        </div>
        <span className="dash-chip"><CalendarDays size={13} aria-hidden />{today}</span>
      </div>
      {sp.error && <div className="mt-3"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-3"><Notice>{sp.notice}</Notice></div>}
      <section aria-label="Your next step" className="dash-next mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-3.5 py-2">
        <div className="min-w-0">
          <MetaLabel className="text-brass">Your next step</MetaLabel>
          <p className="mt-0.5 text-sm font-semibold tracking-tight">{nextEntry.text}</p>
        </div>
        <Link href={nextEntry.href} className={`${buttonVariants({ size: "sm" })} ml-auto`}>
          {nextEntry.action} <ArrowRight size={14} aria-hidden />
        </Link>
      </section>

      {/* 2) Business profile card row. */}
      <section aria-label="Business profile" className="dash-card mt-2 flex flex-col gap-x-5 gap-y-2 p-3.5 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(150deg,#1d4ed8,#0a2a52)] font-mono text-sm font-semibold text-white">{initials}</span>
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-semibold tracking-tight">{user.name}</span>
            <span className="block truncate text-xs text-ink-soft">{user.email}</span>
            <span className="mt-1 block">
              {activeCount > 0
                ? <Badge tone="active"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />Active Client</Badge>
                : <Badge>No active plan</Badge>}
            </span>
          </span>
        </div>
        <dl className="grid min-w-0 flex-1 grid-cols-3 gap-x-3 gap-y-1 text-[13px] sm:gap-x-6">
          <div>
            <dt className="text-xs text-ink-soft">Your Plan</dt>
            <dd className="font-semibold">{activeSubs.length ? activeSubs.map((s) => s.plan.name).join(", ") : "No active plan"}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">Active Services</dt>
            <dd className="font-semibold tabular-nums">{activeCount} / {SERVICE_SIDEBAR.length}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">Next Renewal</dt>
            <dd className="font-semibold tabular-nums">{nextRenewal ? `${fmtIstDate(nextRenewal.currentPeriodEnd)}${nextRenewal.cancelAtPeriodEnd ? " · ends, will not renew" : ""}` : "—"}</dd>
          </div>
        </dl>
        <div className="flex flex-col items-stretch gap-1.5 sm:ml-auto">
          <Link href="/plans" className={buttonVariants({ size: "sm" })}>Upgrade Plan <ArrowRight size={14} aria-hidden /></Link>
          <Link href="/dashboard/billing" className="text-center text-xs font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">Manage Subscription</Link>
        </div>
      </section>

      {/* 3) Five service status cards in one row (desktop);
          list rows on phone (reference mobile). */}
      <div id="services" className="mt-3 flex scroll-mt-24 items-baseline justify-between gap-3 px-1">
        <h2 className="text-[17px] font-semibold tracking-tight">Your Services</h2>
        <MetaLabel as="p" className="text-ink-faint">{activeCount} of {SERVICE_SIDEBAR.length} active</MetaLabel>
      </div>
      <div className="mt-2 divide-y divide-line rounded-[18px] border border-line bg-surface shadow-[0_1px_2px_rgba(11,18,32,.05),0_12px_32px_-18px_rgba(11,18,32,.18)] lg:grid lg:grid-cols-5 lg:gap-3 lg:divide-y-0 lg:border-0 lg:bg-transparent lg:shadow-none">
        {ORDERED_SERVICES.map((s) => {
          const sub = bySlug.get(s.slug);
          const state = subState(sub);
          const task = tasks.find((t) => t.service === s.slug);
          const active = state === "active";
          const grace = inGrace(sub);
          const ServiceIcon = SERVICE_ICON[s.slug] ?? Globe;
          const badge = grace ? <Badge tone="pending">Active · renew soon</Badge>
            : active ? <Badge tone="active"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />{s.slug === "website" && liveSite ? "Live" : "Active"}</Badge>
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
                    ? `${rupees(price.get(s.slug)!.monthlyPaise)}/month or ${rupees(price.get(s.slug)!.yearlyPaise)}/year`
                    : "Not purchased yet.";
          return (
            <section key={s.slug} aria-label={s.label}
              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3.5 py-2.5 lg:flex-col lg:flex-nowrap lg:items-center lg:rounded-[18px] lg:border lg:border-line lg:bg-surface lg:px-3 lg:py-3 lg:text-center lg:shadow-[0_1px_2px_rgba(11,18,32,.05),0_12px_32px_-18px_rgba(11,18,32,.18)]">
              <span aria-hidden className={`dash-icon ${active || grace ? "" : "dash-icon-muted"}`}><ServiceIcon size={19} /></span>
              <div className="min-w-0 flex-1 lg:flex lg:w-full lg:flex-col lg:items-center">
                <h3 className="text-sm font-semibold tracking-tight">{s.slug === "website" ? "Website" : s.label}</h3>
                <p className="mt-0.5">{badge}</p>
                <p className="mt-1 text-xs leading-snug text-ink-soft tabular-nums">{detail}</p>
                {!active && !grace && state !== "pending-payment" && (
                  <details className="mt-1 text-left text-xs lg:text-center">
                    <summary className="flex min-h-8 cursor-pointer items-center py-1 font-semibold text-accent-deep lg:justify-center">What it does &amp; after buying</summary>
                    <p className="leading-relaxed text-ink-soft">{SERVICE_EXPLAIN[s.slug]?.does} {SERVICE_EXPLAIN[s.slug]?.after} Nothing is charged until you confirm at checkout, and the invoice appears in Orders &amp; invoices.</p>
                  </details>
                )}
              </div>
              {grace && sub ? (
                <span className="flex shrink-0 flex-col gap-1.5 max-lg:basis-full lg:mt-auto lg:w-full">
                  <Link href={`/checkout?plan=${s.slug}&billing=${sub.billing}`} className={`${buttonVariants({ size: "sm" })}`}>Renew now</Link>
                  <Link href={s.slug === "website" ? "/dashboard/builder" : `/dashboard/service/${s.slug}`} className={`${buttonVariants({ variant: "outline", size: "sm" })}`}>Open</Link>
                </span>
              ) : active ? (
                <Link href={s.slug === "website" ? "/dashboard/builder" : `/dashboard/service/${s.slug}`}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline lg:mt-auto">
                  Open <ChevronRight size={15} aria-hidden />
                </Link>
              ) : (
                <Link href={`/checkout?plan=${s.slug}&billing=${sub?.billing ?? "MONTHLY"}`}
                  className={`${buttonVariants({ size: "sm" })} shrink-0 tabular-nums max-lg:basis-full lg:mt-auto lg:w-full`}>
                  {state === "pending-payment" ? "Complete payment" : state === "expired" || state === "cancelled" ? "Renew" : "Upgrade"}{price.has(s.slug) ? ` · ${sub?.billing === "YEARLY" ? `${rupees(price.get(s.slug)!.yearlyPaise)}/year` : `${rupees(price.get(s.slug)!.monthlyPaise)}/month`}` : ""}
                </Link>
              )}
            </section>
          );
        })}
      </div>

      {/* 4) Setup Progress | Website Overview | Quick Actions. */}
      <div className="mt-2 grid gap-2 lg:grid-cols-[1fr_1.35fr_0.85fr]">
        <section id="setup" aria-label="Setup progress" className="dash-card scroll-mt-24 p-3.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight">Setup Progress</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">Complete the remaining steps to get maximum value.</p>
            </div>
            <div className="relative h-16 w-16 shrink-0" role="progressbar" aria-valuenow={setupPct} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
              <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90" aria-hidden>
                <circle cx="36" cy="36" r="30" fill="none" stroke="#e2e8f0" strokeWidth="7" />
                <circle cx="36" cy="36" r="30" fill="none" stroke="#2563eb" strokeWidth="7" strokeLinecap="round"
                  strokeDasharray={ringC} strokeDashoffset={ringC - (ringC * setupPct) / 100} />
              </svg>
              <span className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-sm leading-none font-bold tabular-nums">{setupPct}%</span>
                <span className="mt-0.5 text-[8px] font-medium whitespace-nowrap text-ink-soft">{stepsDone} of {steps.length} steps</span>
              </span>
            </div>
          </div>
          <ol className="mt-2 space-y-0.5">
            {steps.map((step, i) => (
              <li key={step.label}>
                <Link href={step.href} className="group flex min-h-9 items-center gap-2.5 rounded-lg px-1 py-1 text-[13px] hover:bg-accent-soft">
                  {step.done
                    ? <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent"><Check size={12} className="text-white" aria-label="Done" /></span>
                    : <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line-strong font-mono text-[11px] text-ink-soft">{i + 1}</span>}
                  <span className={step.done ? "text-ink-soft line-through decoration-line-strong" : "font-medium group-hover:text-accent-deep"}>{step.label}</span>
                </Link>
              </li>
            ))}
          </ol>
          {nextStep
            ? <Link href={nextStep.href} className={`${buttonVariants({ size: "sm" })} mt-2 w-full`}>Continue Setup <ArrowRight size={14} aria-hidden /></Link>
            : <p className="mt-2 rounded-xl bg-accent-soft px-3 py-2.5 text-center text-[13px] font-semibold text-accent-deep">Setup complete. Your website is live.</p>}
        </section>

        <section aria-label="Website overview" className="dash-card p-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight">Website Overview</h2>
            <Link href="/dashboard/builder" className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">
              Open website builder <ArrowUpRight size={13} aria-hidden />
            </Link>
          </div>
          {sites.length ? (
            <div className="mt-3 grid gap-3 min-[480px]:grid-cols-[1.25fr_1fr]">
              <div className="dash-preview">
                <div className="browser-bar" aria-hidden>
                  <span className="browser-dot" /><span className="browser-dot" /><span className="browser-dot" />
                  <span className="browser-url">{sites[0].status === "PUBLISHED" && sites[0].subdomain ? `/site/${sites[0].subdomain}` : sites[0].name}</span>
                </div>
                <div className="dash-preview-body px-3.5 py-3">
                  <p className="text-[15px] font-semibold tracking-tight">{sites[0].name}</p>
                  <p className="mt-0.5 text-xs text-ink-soft">{sites[0].template.name} template</p>
                  <p className="mt-2.5"><Badge tone={sites[0].status === "PUBLISHED" ? "active" : "neutral"}>{sites[0].status === "PUBLISHED" ? "Published" : "Draft"}</Badge></p>
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-ink-soft">Your Website</p>
                {liveSite
                  ? <Link href={`/site/${liveSite.subdomain}`} className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-semibold break-all text-accent-deep tap-inline underline-offset-2 hover:underline">/site/{liveSite.subdomain} <ArrowUpRight size={13} aria-hidden /></Link>
                  : <p className="mt-0.5 text-[13px] font-semibold">Not published yet</p>}
                <div className="mt-2.5 flex flex-col gap-1.5">
                  <Link href={`/dashboard/builder/${sites[0].id}`} className={`${buttonVariants({ size: "sm" })} w-full`}><Pencil size={13} aria-hidden /> Edit Website</Link>
                  {liveSite && <Link href={`/site/${liveSite.subdomain}`} className={`${buttonVariants({ variant: "outline", size: "sm" })} w-full`}>View Live <ArrowUpRight size={13} aria-hidden /></Link>}
                  <Link href="/dashboard/domain" className={`${buttonVariants({ variant: "outline", size: "sm" })} w-full`}><Link2 size={13} aria-hidden /> Manage Domain</Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-3">
              <p className="text-sm leading-relaxed text-ink-soft">No website yet. Choose a template and build your first draft.</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <Link href="/dashboard/builder" className={buttonVariants({ size: "sm" })}>Edit Website</Link>
                <Link href="/dashboard/domain" className={buttonVariants({ variant: "outline", size: "sm" })}><Link2 size={13} aria-hidden /> Manage Domain</Link>
              </div>
            </div>
          )}
          {sites.length > 1 && (
            <ul className="mt-3 divide-y divide-line border-t border-line">
              {sites.slice(1).map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-2 py-2 text-[13px]">
                  <Link href={`/dashboard/builder/${s.id}`} className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">{s.name}</Link>
                  <Badge tone={s.status === "PUBLISHED" ? "active" : "neutral"}>{s.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
                  <span className="text-ink-soft">{s.template.name}</span>
                  {s.status === "PUBLISHED" && s.subdomain && <Link href={`/site/${s.subdomain}`} className="ml-auto inline-flex items-center gap-1 font-medium text-accent-deep tap-inline underline-offset-2 hover:underline">View live <ArrowUpRight size={13} aria-hidden /></Link>}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 border-t border-line pt-2.5">
            {domains.length ? (
              <ul className="space-y-1.5">
                {domains.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-2 text-[13px]">
                    <span className="font-mono text-xs font-medium">{d.kind === "SUBDOMAIN" ? `/site/${d.host.split(".")[0]}` : d.host}</span>
                    <Badge tone={d.status === "ACTIVE" ? "active" : "pending"}>{label(DOMAIN_LABEL, d.status)}</Badge>
                  </li>
                ))}
              </ul>
            ) : <p className="text-[13px] text-ink-soft">No domain yet — set one up in a minute.</p>}
          </div>
        </section>

        <section aria-label="Quick actions" className="dash-card p-3.5">
          <h2 className="text-[15px] font-semibold tracking-tight">Quick Actions</h2>
          <ul className="mt-2 divide-y divide-line">
            {[
              { href: "/dashboard/builder", label: "Edit Website", Icon: LayoutTemplate },
              { href: "/dashboard/domain", label: "Domain setup", Icon: Link2 },
              { href: "/dashboard/orders", label: "Orders & invoices", Icon: ReceiptText },
              { href: "/dashboard/support", label: "Create Support Ticket", Icon: LifeBuoy },
              { href: "/dashboard/reports", label: "View report", Icon: CalendarDays },
            ].map(({ href, label: qaLabel, Icon }) => (
              <li key={href}>
                <Link href={href} className="group flex min-h-9 items-center gap-2.5 py-1 text-[13px] font-medium hover:text-accent-deep">
                  <Icon size={16} aria-hidden className="shrink-0 text-accent-deep" />
                  <span className="min-w-0 flex-1">{qaLabel}</span>
                  <ChevronRight size={15} aria-hidden className="shrink-0 text-ink-faint group-hover:text-accent" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* 5) Current Deliveries | Pending Approvals. */}
      <div className="mt-2 grid gap-2 lg:grid-cols-2">
        <section aria-label="Current deliveries" className="dash-card p-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight">Current Deliveries</h2>
            <Link href="/dashboard/progress" className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">
              View All <ArrowRight size={13} aria-hidden />
            </Link>
          </div>
          {tasks.length ? (
            <ul className="mt-1 divide-y divide-line">
              {tasks.map((t) => {
                const stage = Math.max(0, ["SETUP", "IN_PROGRESS", "WAITING_CLIENT", "LIVE"].indexOf(t.status));
                const pct = Math.round(((stage + 1) / 4) * 100);
                const svc = SERVICE_SIDEBAR.find((x) => x.slug === t.service);
                const TaskIcon = SERVICE_ICON[t.service] ?? Globe;
                return (
                  <li key={t.id} className="py-3 first:pt-2 last:pb-0">
                    <div className="flex items-center gap-2.5">
                      <span aria-hidden className="dash-icon" style={{ width: 34, height: 34, borderRadius: 10 }}><TaskIcon size={16} /></span>
                      <span className="min-w-0 flex-1">
                        <Link href={t.service === "website" ? "/dashboard/builder" : `/dashboard/service/${t.service}`}
                          className="block truncate text-sm font-semibold tap-inline underline-offset-2 hover:underline">{svc?.label ?? t.service}</Link>
                        <span className="block truncate text-xs text-ink-soft">{t.note}</span>
                      </span>
                      <Badge tone={t.status === "LIVE" ? "active" : "pending"}>{label(TASK_LABEL, t.status)}</Badge>
                    </div>
                    <div className="mt-2 flex items-center gap-2.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper-deep" role="progressbar"
                        aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${svc?.label ?? t.service} progress`}>
                        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs font-semibold text-ink-soft tabular-nums">{pct}%</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              No delivery in progress yet.{activeCount === 0 ? " Choose a plan and our team starts here." : " Work updates from our team will show here."}
            </p>
          )}
        </section>

        <section aria-label="Pending approvals" className="dash-card p-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight">Pending Approvals{waitingApproval > 0 ? ` (${waitingApproval})` : ""}</h2>
            <Link href="/dashboard/progress" className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">
              View All <ArrowRight size={13} aria-hidden />
            </Link>
          </div>
          {waiting.length ? (
            <ul className="mt-1 divide-y divide-line">
              {waiting.map((d) => {
                const svc = SERVICE_SIDEBAR.find((x) => x.slug === d.service);
                const href = d.service === "website" ? "/dashboard/builder" : `/dashboard/service/${d.service}`;
                return (
                  <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-2 last:pb-0">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{d.title}</span>
                      <span className="block text-xs text-ink-soft">{svc?.label ?? d.service} · {fmtDate(d.createdAt)}</span>
                    </span>
                    <span className="flex shrink-0 gap-1.5">
                      <Link href={href} className={buttonVariants({ size: "sm" })}>Review</Link>
                      <Link href={href} className={buttonVariants({ variant: "outline", size: "sm" })}>Request changes</Link>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">Nothing waiting for your approval. New work from our team will appear here for your review.</p>
          )}
        </section>
      </div>

      {/* 6) Recent Orders & Invoices | Support Tickets | Grow. */}
      <div className="mt-3 grid gap-3 lg:grid-cols-[1.4fr_1fr_0.9fr]">
        <section aria-label="Recent orders and invoices" className="dash-card p-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight">Recent Orders &amp; Invoices</h2>
            <Link href="/dashboard/orders" className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">
              View All <ArrowRight size={13} aria-hidden />
            </Link>
          </div>
          {orders.length ? (
            <ul className="mt-1 divide-y divide-line">
              {orders.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-x-2.5 gap-y-1 py-2.5 text-[13px] first:pt-2 last:pb-0">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{o.itemName}</span>
                    <span className="block text-xs text-ink-faint tabular-nums">
                      {fmtDate(o.createdAt)}{o.invoice ? <> · <span className="font-mono">Invoice {o.invoice.number}</span></> : ""}
                    </span>
                  </span>
                  <Badge tone={o.status === "PAID" ? "active" : o.status === "PENDING_PAYMENT" ? "pending" : "expired"}>{label(ORDER_LABEL, o.status)}</Badge>
                  {o.testMode && <span className="text-xs font-medium text-marigold">test payment</span>}
                  <span className="ml-auto font-semibold tabular-nums">{rupees(o.amountPaise)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-3 [&>div]:px-4 [&>div]:py-6">
              <EmptyState title="No orders yet."
                action={nextEntry.action === "See plans" ? undefined : <Link href="/plans" className={buttonVariants({ size: "sm" })}>See plans</Link>}>
                Choose a plan to get started.
              </EmptyState>
            </div>
          )}
        </section>

        <section aria-label="Support tickets" className="dash-card flex flex-col p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight">Support Tickets</h2>
            <Link href="/dashboard/support" className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">
              View All <ArrowRight size={13} aria-hidden />
            </Link>
          </div>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">
            {tickets > 0
              ? <>You have <strong className="text-ink tabular-nums">{tickets} open support {tickets === 1 ? "ticket" : "tickets"}</strong>. Open Support to read replies and continue the conversation.</>
              : "No open support tickets. Need help with anything? Create a ticket and our team replies there."}
          </p>
          <Link href="/dashboard/support" className={`${buttonVariants({ variant: tickets > 0 ? "primary" : "outline", size: "sm" })} mt-3 w-full`}>
            <LifeBuoy size={14} aria-hidden /> {tickets > 0 ? "View support" : "Create Ticket"}
          </Link>
        </section>

        <section aria-label="Grow your business" className="flex flex-col rounded-[18px] border border-[#bfdbfe] bg-[linear-gradient(160deg,#eff6ff,#ffffff_65%)] p-4 shadow-[0_1px_2px_rgba(11,18,32,.05),0_12px_32px_-18px_rgba(37,99,235,.35)]">
          <span aria-hidden className="dash-icon"><Rocket size={18} /></span>
          <h2 className="mt-2.5 text-[15px] font-semibold tracking-tight">Grow Your Business with More Services</h2>
          {notPurchased.length ? (
            <>
              <p className="mt-1 flex-1 text-[13px] leading-relaxed text-ink-soft">
                Add {notPurchased.map((s) => s.slug === "website" ? "Website" : s.label).join(", ")} to get more leads and customers.
              </p>
              <ul className="mt-2 space-y-1 text-[13px]">
                {notPurchased.slice(0, 3).map((s) => (
                  <li key={s.slug} className="flex items-baseline justify-between gap-2">
                    <span className="font-medium">{s.slug === "website" ? "Website" : s.label}</span>
                    {price.has(s.slug) && <span className="font-semibold text-accent-deep tabular-nums">{rupees(price.get(s.slug)!.monthlyPaise)}/month</span>}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-1 flex-1 text-[13px] leading-relaxed text-ink-soft">All {SERVICE_SIDEBAR.length} services are active on your account. Renewal dates are in your profile card above.</p>
          )}
          <Link href="/plans" className={`${buttonVariants({ size: "sm" })} mt-3 w-full`}>Upgrade Now <ArrowRight size={14} aria-hidden /></Link>
        </section>
      </div>

      {/* Compact strip: this-month numbers + daily/weekly report,
          kept below the reference order, nothing deleted. */}
      <section aria-label="This month and report" className="dash-card mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-[13px]">
        <p className="tabular-nums">
          <MetaLabel as="span" className="mr-2 text-ink-soft">This month</MetaLabel>
          {activeCount} active · {rupees(paidThisMonth)} paid{testPaidThisMonth > 0 ? <span className="font-medium text-marigold"> ({testPaidThisMonth} test payment{testPaidThisMonth === 1 ? "" : "s"} excluded)</span> : ""} · {deliverables.length} deliverable{deliverables.length === 1 ? "" : "s"} · {waitingApproval} waiting for approval
        </p>
        <p className="tabular-nums text-ink-soft">
          Today: {leadsToday} lead{leadsToday === 1 ? "" : "s"} · {ordersToday} order{ordersToday === 1 ? "" : "s"} · {workToday} work update{workToday === 1 ? "" : "s"}
          {" "}· Last 7 days: {leadsWeek} leads · {ordersWeek} orders · {workWeek} work updates
        </p>
        <Link href="/dashboard/reports" className="ml-auto inline-flex items-center gap-1 font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">
          View report <ArrowRight size={13} aria-hidden />
        </Link>
      </section>

      {/* Renewal value: full real detail, compact behind one expand. */}
      {activeCount > 0 && (
        <details className="dash-card mt-3 px-4 py-3">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold tracking-tight">
            What your renewal keeps running
            <span className="ml-2 text-xs font-medium text-ink-soft">included, delivered this month, renewal dates</span>
          </summary>
          <div className="divide-y divide-line">
            {activeSubs.map((sub) => {
              // IST calendar days between today (IST) and the renewal
              // date as displayed (fmtDate/fmtIstDate, IST) — one helper
              // pair, so date and days-left can never disagree by one
              // (the old ceil-of-hours gave 31 for a date 30 IST days away).
              const days = Math.max(0, Math.round((istDayStart(sub.currentPeriodEnd).getTime() - istDayStart().getTime()) / 86400000));
              const mine = deliverables.filter((d) => d.service === sub.plan.slug);
              const approved = mine.filter((d) => d.status === "APPROVED" || d.status === "DELIVERED").length;
              const included = sub.plan.deliverables.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 4);
              return (
                <div key={sub.id} className="py-3 first:pt-1 last:pb-1">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="text-sm font-semibold">{sub.plan.name}</h3>
                    <span className="text-sm font-semibold tabular-nums">{rupees(sub.billing === "YEARLY" ? sub.plan.yearlyPaise : sub.plan.monthlyPaise)}/{sub.billing === "YEARLY" ? "year" : "month"}</span>
                    <span className="text-xs text-ink-soft tabular-nums">{sub.cancelAtPeriodEnd ? `Ends ${fmtIstDate(sub.currentPeriodEnd)} (IST) · will not renew` : `Renews ${fmtIstDate(sub.currentPeriodEnd)} (IST) · ${days} day${days === 1 ? "" : "s"} left`}</span>
                    <Link href={`/checkout?plan=${sub.plan.slug}&billing=${sub.billing}`} className="ml-auto text-sm font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">Renew early</Link>
                  </div>
                  {included.length > 0 && (
                    <ul className="mt-2 grid gap-1 text-[13px] text-ink-soft sm:grid-cols-2">
                      {included.map((line) => <li key={line} className="flex gap-1.5"><Check size={14} aria-hidden className="mt-0.5 shrink-0 text-accent-deep" />{line}</li>)}
                    </ul>
                  )}
                  <p className="mt-2 text-xs text-ink-faint tabular-nums">
                    This month: {mine.length} deliverable{mine.length === 1 ? "" : "s"} recorded · {approved} approved
                    {sub.plan.slug === "website" ? ` · ${sites.filter((x) => x.status === "PUBLISHED").length} website${sites.filter((x) => x.status === "PUBLISHED").length === 1 ? "" : "s"} published` : ""}
                    {mine.length === 0 ? " · nothing recorded yet this month" : ""}
                  </p>
                </div>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}

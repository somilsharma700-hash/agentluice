import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Globe, MessageCircle, Share2, Megaphone, Sparkles, LayoutTemplate, Link2, ReceiptText, LifeBuoy, LayoutGrid, Wallet, PackageCheck, ClipboardCheck, CalendarDays } from "lucide-react";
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
  const activeCount = subs.filter((s) => isActive(s)).length;
  // Money honesty (same rule as admin): test payments activate a
  // service but are not money paid — never count them as paid.
  const paidThisMonth = paidOrders.filter((o) => !o.testMode).reduce((a, o) => a + o.amountPaise, 0);
  const testPaidThisMonth = paidOrders.filter((o) => o.testMode).length;
  const waitingApproval = deliverables.filter((d) => d.status === "WAITING_APPROVAL").length;
  const firstWaiting = deliverables.find((d) => d.status === "WAITING_APPROVAL");
  const steps = [
    { done: activeCount > 0, label: "Choose a plan (monthly or yearly)", href: "/plans" },
    { done: sites.length > 0, label: "Choose a template and build your website", href: "/dashboard/builder" },
    { done: domains.length > 0 || sites.some((s) => s.status === "PUBLISHED"), label: "Set up your website address or domain", href: "/dashboard/domain" },
    { done: sites.some((s) => s.status === "PUBLISHED"), label: "Publish and go live", href: sites[0] ? `/dashboard/builder/${sites[0].id}` : "/dashboard/builder" },
  ];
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
  return (
    <div className="rise">
      <div className="dash-welcome flex flex-wrap items-center justify-between gap-3 px-5 py-5">
        <div>
          <span className="dash-chip"><CalendarDays size={13} aria-hidden />{today}</span>
          <h1 className="display-md mt-2.5">Welcome, {user.name.split(" ")[0]}</h1>
          <p className="mt-0.5 text-[13px] text-ink-soft">Your services, website and domain — all here.</p>
        </div>
        {/* No duplicate CTA: when the next step itself is "See plans",
            the header button would say the same thing twice (doc 102). */}
        {nextEntry.action !== "See plans" && (
          <Link href="/plans" className={buttonVariants({ variant: "outline", size: "sm" })}>
            See plans <ArrowRight size={14} aria-hidden />
          </Link>
        )}
      </div>
      {sp.error && <div className="mt-4"><Notice tone="err">{sp.error}</Notice></div>}
      {sp.notice && <div className="mt-4"><Notice>{sp.notice}</Notice></div>}

      <section aria-label="Your next step" className="dash-next mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
        <div className="min-w-0">
          <MetaLabel className="text-brass">Your next step</MetaLabel>
          <p className="mt-1 text-[15px] font-semibold tracking-tight">{nextEntry.text}</p>
        </div>
        <Link href={nextEntry.href} className={`${buttonVariants({ size: "sm" })} ml-auto`}>
          {nextEntry.action} <ArrowRight size={14} aria-hidden />
        </Link>
      </section>

      {/* Quick Actions (reference placement, user 2026-12-21): one
          compact row of real doors, no invented actions. */}
      <section aria-label="Quick actions" className="mt-4">
        <h2 className="text-[15px] font-semibold tracking-tight">Quick actions</h2>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { href: "/dashboard/builder", label: "Website builder", Icon: LayoutTemplate },
            { href: "/dashboard/domain", label: "Domain setup", Icon: Link2 },
            { href: "/dashboard/orders", label: "Orders & invoices", Icon: ReceiptText },
            { href: "/dashboard/support", label: "Support", Icon: LifeBuoy },
          ].map(({ href, label: qaLabel, Icon }) => (
            <Link key={href} href={href} className="dash-quick flex min-h-11 items-center gap-2.5 px-3.5 py-3 text-sm font-semibold">
              <span aria-hidden className="dash-icon" style={{ width: 34, height: 34, borderRadius: 10 }}><Icon size={16} /></span>
              {qaLabel}
            </Link>
          ))}
        </div>
      </section>

      <section aria-label="This month" className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <MetaLabel as="h2" className="text-ink-soft">
            This month <span className="ml-2 hidden font-medium tracking-normal whitespace-nowrap text-ink-faint normal-case sm:inline">{today}</span>
          </MetaLabel>
          {tickets > 0 ? (
            <p className="text-xs text-ink-soft">
              {tickets} open support {tickets === 1 ? "ticket" : "tickets"} ·{" "}
              <Link href="/dashboard/support" className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">View support</Link>
            </p>
          ) : (
            <p className="text-xs text-ink-soft">No open support tickets.</p>
          )}
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {[
            { dt: "Active services", dd: String(activeCount), href: "#services", note: "", Icon: LayoutGrid },
            { dt: "Paid this month", dd: rupees(paidThisMonth), href: "/dashboard/orders", note: testPaidThisMonth > 0 ? `${testPaidThisMonth} test payment${testPaidThisMonth === 1 ? "" : "s"} excluded` : "", Icon: Wallet },
            { dt: "Deliverables", dd: String(deliverables.length), href: "#services", note: "", Icon: PackageCheck },
            { dt: "Waiting for approval", dd: String(waitingApproval), href: firstWaiting ? `/dashboard/service/${firstWaiting.service}` : "#services", note: "", Icon: ClipboardCheck },
          ].map(({ dt, dd, href, note, Icon }) => (
            <Link key={dt} href={href} className="dash-kpi block px-4 py-4">
              <span aria-hidden className="dash-icon"><Icon size={18} /></span>
              <span className="mt-2.5 block text-xs font-medium text-ink-soft">{dt}</span>
              <span className="mt-1 block text-[26px] leading-none font-semibold tracking-tight tabular-nums">{dd}</span>
              {note ? <span className="mt-1 block text-[11px] font-medium text-marigold">{note}</span> : null}
            </Link>
          ))}
        </div>
      </section>

      <section aria-label="Daily and weekly report" className="dash-card mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
        <div className="min-w-0">
          <MetaLabel as="h2" className="text-ink-soft">Daily &amp; weekly report</MetaLabel>
          <p className="mt-1 text-sm tabular-nums">
            Today: {leadsToday} lead{leadsToday === 1 ? "" : "s"} · {ordersToday} order{ordersToday === 1 ? "" : "s"} · {workToday} work update{workToday === 1 ? "" : "s"}
            <span className="text-ink-soft"> · Last 7 days: {leadsWeek} leads · {ordersWeek} orders · {workWeek} work updates</span>
          </p>
        </div>
        <Link href="/dashboard/reports" className={`${buttonVariants({ size: "sm" })} ml-auto`}>
          View report <ArrowRight size={14} aria-hidden />
        </Link>
      </section>

      <div id="services" className="mt-6 flex scroll-mt-24 items-baseline justify-between gap-3">
        <h2 className="display-md text-[22px]">Your services</h2>
        <MetaLabel as="p" className="hidden text-ink-faint sm:block">
          {activeCount} of {SERVICE_SIDEBAR.length} active
        </MetaLabel>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
        {SERVICE_SIDEBAR.map((s) => {
          const sub = bySlug.get(s.slug);
          const state = subState(sub);
          const task = tasks.find((t) => t.service === s.slug);
          const active = state === "active";
          const grace = inGrace(sub);
          const ServiceIcon = SERVICE_ICON[s.slug] ?? Globe;
          return (
            <section key={s.slug} className={`dash-card dash-card-hover flex flex-col p-5 ${active ? "" : "bg-surface-2/60"}`}>
              <div className="flex items-start justify-between gap-2">
                <h3 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
                  <span aria-hidden className={`dash-icon ${active ? "" : "dash-icon-muted"}`}>
                    <ServiceIcon size={19} />
                  </span>
                  {s.label}
                </h3>
                {grace ? <Badge tone="pending">Active · renew soon</Badge>
                  : active ? <Badge tone="active"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />Active</Badge>
                  : state === "expired" ? <Badge tone="expired">Expired</Badge>
                  : state === "cancelled" ? <Badge>Cancelled</Badge>
                  : state === "pending-payment" ? <Badge tone="pending">Pending payment</Badge>
                  : <Badge>Not purchased</Badge>}
              </div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">
                {grace && sub?.graceUntil
                  ? `Ended ${fmtDate(sub.currentPeriodEnd)} · on until ${fmtDate(sub.graceUntil)} — renew to keep it live.`
                  : active && sub
                  ? `Active until ${fmtDate(sub.currentPeriodEnd)}${sub.cancelAtPeriodEnd ? " · will not renew" : ""}${task && task.status !== "LIVE" ? ` · Team: ${label(TASK_LABEL, task.status)}` : task ? " · Live" : ""}`
                  : state === "expired" && sub
                    ? `Your plan ended on ${fmtDate(sub.currentPeriodEnd)}. Renew to restart the service.`
                    : state === "pending-payment"
                      ? "Your order is awaiting payment."
                      : SERVICE_EXPLAIN[s.slug]?.does ?? "Not purchased yet."}
              </p>
              {!active && !grace && state !== "pending-payment" && price.has(s.slug) && (
                <details className="mt-3 text-sm">
                  <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-accent-deep">Price and what happens after buying</summary>
                  <p className="mt-1 leading-relaxed text-ink-soft">
                    {rupees(price.get(s.slug)!.monthlyPaise)}/month or {rupees(price.get(s.slug)!.yearlyPaise)}/year. {SERVICE_EXPLAIN[s.slug]?.after} Nothing is charged until you confirm at checkout, and the invoice appears in Orders &amp; invoices.
                  </p>
                </details>
              )}
              <div className="mt-4 border-t border-line pt-4">
                {grace && sub
                  ? <span className="flex flex-wrap gap-2">
                      <Link href={`/checkout?plan=${s.slug}&billing=${sub.billing}`} className={`${buttonVariants({ size: "sm" })} w-full sm:w-auto`}>Renew now <ArrowRight size={14} aria-hidden /></Link>
                      <Link href={s.slug === "website" ? "/dashboard/builder" : `/dashboard/service/${s.slug}`} className={`${buttonVariants({ variant: "outline", size: "sm" })} w-full sm:w-auto`}>Open service</Link>
                    </span>
                  : active
                  ? <Link href={s.slug === "website" ? "/dashboard/builder" : `/dashboard/service/${s.slug}`} className={`${buttonVariants({ variant: "outline", size: "sm" })} w-full sm:w-auto`}>Open service <ArrowRight size={14} aria-hidden /></Link>
                  : <Link href={`/checkout?plan=${s.slug}&billing=${sub?.billing ?? "MONTHLY"}`} className={`${buttonVariants({ size: "sm" })} w-full tabular-nums sm:w-auto`}>
                      {state === "pending-payment" ? "Complete payment" : state === "expired" || state === "cancelled" ? "Renew" : "Upgrade"}{price.has(s.slug) ? (sub?.billing === "YEARLY" ? ` · ${rupees(price.get(s.slug)!.yearlyPaise)}/year` : ` · ${rupees(price.get(s.slug)!.monthlyPaise)}/month`) : ""}
                    </Link>}
              </div>
            </section>
          );
        })}
      </div>

      {activeCount > 0 && (
        <section aria-label="Renewal value" className="dash-card mt-4 p-5">
          <h2 className="text-[15px] font-semibold tracking-tight">What your renewal keeps running</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">Real records from your account — what is included, what was delivered this month, and when each plan renews.</p>
          <div className="mt-3 divide-y divide-line">
            {subs.filter((sub) => isActive(sub)).map((sub) => {
              // IST calendar days between today (IST) and the renewal
              // date as displayed (fmtDate/fmtIstDate, IST) — one helper
              // pair, so date and days-left can never disagree by one
              // (the old ceil-of-hours gave 31 for a date 30 IST days away).
              const days = Math.max(0, Math.round((istDayStart(sub.currentPeriodEnd).getTime() - istDayStart().getTime()) / 86400000));
              const mine = deliverables.filter((d) => d.service === sub.plan.slug);
              const approved = mine.filter((d) => d.status === "APPROVED" || d.status === "DELIVERED").length;
              const included = sub.plan.deliverables.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 4);
              return (
                <div key={sub.id} className="py-3 first:pt-1 last:pb-0">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="text-sm font-semibold">{sub.plan.name}</h3>
                    <span className="text-sm font-semibold tabular-nums">{rupees(sub.billing === "YEARLY" ? sub.plan.yearlyPaise : sub.plan.monthlyPaise)}/{sub.billing === "YEARLY" ? "year" : "month"}</span>
                    <span className="text-xs text-ink-soft tabular-nums">{sub.cancelAtPeriodEnd ? `Ends ${fmtIstDate(sub.currentPeriodEnd)} (IST) · will not renew` : `Renews ${fmtIstDate(sub.currentPeriodEnd)} (IST) · ${days} day${days === 1 ? "" : "s"} left`}</span>
                    <Link href={`/checkout?plan=${sub.plan.slug}&billing=${sub.billing}`} className="ml-auto text-sm font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">Renew early</Link>
                  </div>
                  {included.length > 0 && (
                    <ul className="mt-2 grid gap-1 text-sm text-ink-soft sm:grid-cols-2">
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
        </section>
      )}

      {/* Your Website preview (reference placement): real site name,
          template, status and address only — no fake screenshot. */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section aria-label="Your website" className="dash-card flex flex-col p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight">Your website</h2>
            <Link href="/dashboard/builder" className="inline-flex items-center gap-1 text-sm font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">
              Open website builder <ArrowUpRight size={14} aria-hidden />
            </Link>
          </div>
          {sites.length ? (
            <>
              <div className="dash-preview mt-3">
                <div className="browser-bar" aria-hidden>
                  <span className="browser-dot" /><span className="browser-dot" /><span className="browser-dot" />
                  <span className="browser-url">{sites[0].status === "PUBLISHED" && sites[0].subdomain ? `/site/${sites[0].subdomain}` : sites[0].name}</span>
                </div>
                <div className="dash-preview-body px-5 py-6">
                  <p className="text-lg font-semibold tracking-tight">{sites[0].name}</p>
                  <p className="mt-1 text-sm text-ink-soft">{sites[0].template.name} template</p>
                  <p className="mt-3"><Badge tone={sites[0].status === "PUBLISHED" ? "active" : "neutral"}>{sites[0].status === "PUBLISHED" ? "Published" : "Draft"}</Badge></p>
                </div>
              </div>
              <ul className="mt-3 divide-y divide-line">
                {sites.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm first:pt-0 last:pb-0">
                    <Link href={`/dashboard/builder/${s.id}`} className="font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">{s.name}</Link>
                    <Badge tone={s.status === "PUBLISHED" ? "active" : "neutral"}>{s.status === "PUBLISHED" ? "Published" : "Draft"}</Badge>
                    <span className="text-ink-soft">{s.template.name}</span>
                    {s.status === "PUBLISHED" && s.subdomain && <Link href={`/site/${s.subdomain}`} className="ml-auto inline-flex items-center gap-1 font-medium text-accent-deep tap-inline underline-offset-2 hover:underline">View live <ArrowUpRight size={13} aria-hidden /></Link>}
                  </li>
                ))}
              </ul>
            </>
          ) : <p className="mt-2 text-sm leading-relaxed text-ink-soft">No website yet. Choose a template and build your first draft.</p>}
        </section>
        <section aria-label="Your domain" className="dash-card flex flex-col p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight">Your domain</h2>
            <Link href="/dashboard/domain" className="inline-flex items-center gap-1 text-sm font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">
              Set up domain <ArrowUpRight size={14} aria-hidden />
            </Link>
          </div>
          {domains.length ? (
            <ul className="mt-3 divide-y divide-line">
              {domains.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm first:pt-0 last:pb-0">
                  <span className="font-mono text-[13px] font-medium">{d.kind === "SUBDOMAIN" ? `/site/${d.host.split(".")[0]}` : d.host}</span>
                  <Badge tone={d.status === "ACTIVE" ? "active" : "pending"}>{label(DOMAIN_LABEL, d.status)}</Badge>
                </li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm leading-relaxed text-ink-soft">No domain yet — set one up in a minute.</p>}
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section id="setup" aria-label="Service delivery progress" className="dash-card scroll-mt-24 p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight">Service delivery progress</h2>
            <p className="text-sm font-semibold text-accent-deep tabular-nums">
              {Math.round((steps.filter((x) => x.done).length / steps.length) * 100)}% · {steps.filter((x) => x.done).length}/{steps.length}
            </p>
          </div>
          <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-paper-deep" role="progressbar"
            aria-valuenow={Math.round((steps.filter((x) => x.done).length / steps.length) * 100)}
            aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
            <div className="h-full rounded-full bg-accent transition-[width]"
              style={{ width: `${Math.round((steps.filter((x) => x.done).length / steps.length) * 100)}%` }} />
          </div>
          <ol className="mt-2 divide-y divide-line">
            {steps.map((step, i) => (
              <li key={step.label}>
                <Link href={step.href} className="group flex items-center gap-3 py-3 text-sm">
                  {step.done
                    ? <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft"><Check size={12} className="text-accent-deep" aria-label="Done" /></span>
                    : <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line-strong font-mono text-[11px] text-ink-soft">{i + 1}</span>}
                  <span className={step.done ? "text-ink-soft line-through decoration-line-strong" : "font-medium text-ink group-hover:text-accent-deep"}>{step.label}</span>
                  <ArrowRight size={14} aria-hidden className="ml-auto shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
                </Link>
              </li>
            ))}
          </ol>
          {tasks.length > 0 && (
            <ul className="mt-2 divide-y divide-line border-t border-line">
              {tasks.map((t) => {
                const stage = ["SETUP", "IN_PROGRESS", "WAITING_CLIENT", "LIVE"].indexOf(t.status);
                const svc = SERVICE_SIDEBAR.find((x) => x.slug === t.service);
                return (
                  <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3 text-sm last:pb-0">
                    <span className="font-medium">{svc?.label ?? t.service}</span>
                    <span aria-hidden className="flex gap-1">
                      {[0, 1, 2, 3].map((i) => (
                        <span key={i} className={`h-1.5 w-6 rounded-full ${i <= stage ? "bg-accent" : "bg-paper-deep"}`} />
                      ))}
                    </span>
                    <span className="text-xs font-semibold text-accent-deep">{label(TASK_LABEL, t.status)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <section aria-label="Recent activity" className="dash-card p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight">Recent activity</h2>
            <Link href="/dashboard/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-accent-deep tap-inline underline-offset-2 hover:underline">
              All orders &amp; invoices <ArrowUpRight size={14} aria-hidden />
            </Link>
          </div>
          {orders.length ? (
            <ul className="mt-2 divide-y divide-line">
              {orders.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm first:pt-2 last:pb-0">
                  <span className="font-medium">{o.itemName}</span>
                  <Badge tone={o.status === "PAID" ? "active" : o.status === "PENDING_PAYMENT" ? "pending" : "expired"}>{label(ORDER_LABEL, o.status)}</Badge>
                  {o.testMode && <span className="text-xs font-medium text-marigold">test payment</span>}
                  <span className="text-xs text-ink-faint tabular-nums">{fmtDate(o.createdAt)}</span>
                  {o.invoice && <span className="font-mono text-xs text-ink-soft">Invoice {o.invoice.number}</span>}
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
      </div>
    </div>
  );
}

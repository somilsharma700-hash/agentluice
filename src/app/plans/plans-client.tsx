"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Plus, X } from "lucide-react";
import { buttonVariants } from "@/components/ui-primitives";
import { choosePlanLabel, displayPlanName, planCtaHref, useSignedIn } from "@/components/plan-cta";

// Exact paise (mirrors lib/catalog rupees): never round away paise.
const rupees = (paise: number) =>
  "₹" + (paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2,
  });
// Yearly as clean per-month equivalent (display only; charge = yearly).
const monthlyEquivalent = (yearlyPaise: number) =>
  rupees(Math.round(yearlyPaise / 1200) * 100);

export type PlanData = {
  id: string; slug: string; name: string; tagline: string; description: string;
  monthlyPaise: number; yearlyPaise: number; deliverables: string;
};

/* Comparison rows derived from each plan's own deliverables text, so
   the matrix stays truthful when deliverables are edited in admin. */
const MATRIX: { label: string; keywords: string[]; strip?: string }[] = [
  { label: "Main service included", keywords: [] },
  { label: "Monthly summary or check", keywords: ["Monthly summary", "Monthly check"] },
  { label: "Setup timing", keywords: ["draft in one sitting", "First posts", "Campaign live", "First audit", "within"] },
  { label: "Charged separately", keywords: ["separately", "separate"] },
  { label: "Not included", keywords: ["Not included"], strip: "Not included:" },
];

function matrixCell(plan: PlanData, row: (typeof MATRIX)[number]): string {
  const lines = plan.deliverables.replaceAll("a AgentLuice", "an AgentLuice").replaceAll("a AgentLuice", "an AgentLuice").replaceAll("AgentLuice", "AgentLuice").split("\n").filter(Boolean);
  if (row.keywords.length === 0) return lines[0] ?? "—";
  const hit = lines.find((l) => row.keywords.some((k) => l.toLowerCase().includes(k.toLowerCase())));
  if (!hit) return "—";
  return row.strip && hit.startsWith(row.strip) ? hit.slice(row.strip.length).trim() : hit;
}

/** Billing toggle switches prices client-side (no reload, no scroll
    jump) and keeps the URL shareable: /plans?billing=YEARLY still
    opens yearly, and toggling updates the query in place. */
export function PlansClient({ plans, initialYearly, popularSlug = null }: { plans: PlanData[]; initialYearly: boolean; popularSlug?: string | null }) {
  const signedIn = useSignedIn();
  const [yearly, setYearly] = useState(initialYearly);
  // ?billing=YEARLY deep link, read client-side so /plans stays
  // ISR-cached (server searchParams forced no-store rendering).
  useEffect(() => {
    const b = new URLSearchParams(window.location.search).get("billing");
    if (b?.toUpperCase() === "YEARLY") setYearly(true);
  }, []);
  // Plan builder: services on "your counter". Checkout is a single
  // cart (?plan=first&queue=rest): one confirm, one payment, one
  // invoice for the whole selection. A one-at-a-time queue remains
  // available on the checkout page as a fallback.
  const [selected, setSelected] = useState<string[]>([]); // nothing pre-selected: visitor chooses
  const [goal, setGoal] = useState("");
  // Short labels + wrap (X-11): all five goals visible on a 390px
  // phone in two chip rows, no sideways scroll and no mid-word clip.
  // Order packs row 1 (website/social/enquiries) then the two combos.
  const GOALS: [string, string[]][] = [
    ["Get a website", ["website"]],
    ["Social posts", ["social"]],
    ["More enquiries", ["website", "ads"]],
    ["Website + WhatsApp", ["website", "whatsapp"]],
    ["Found on Google & AI", ["website", "geo"]],
  ];
  const toggle = (slug: string) =>
    setSelected((cur) => (cur.includes(slug) ? cur.filter((x) => x !== slug) : [...cur, slug]));
  const picked = plans.filter((p) => selected.includes(p.slug));
  const total = picked.reduce((sum, p) => sum + (yearly ? p.yearlyPaise : p.monthlyPaise), 0);
  const yearlySaving = picked.reduce((sum, p) => sum + Math.max(0, p.monthlyPaise * 12 - p.yearlyPaise), 0);
  const choose = (y: boolean) => {
    setYearly(y);
    const url = new URL(window.location.href);
    url.searchParams.set("billing", y ? "YEARLY" : "MONTHLY");
    window.history.replaceState(null, "", url);
  };
  const fromPaise = plans.length ? Math.min(...plans.map((p) => (yearly ? p.yearlyPaise : p.monthlyPaise))) : 0;
  return (
    <>
      {/* Single starting-price anchor beside the toggle, so a price is
          visible in the first phone viewport. Derived from the cheapest
          plan — not a second price block; each plan's one price + buy
          stays in its row below. */}
      <div className="mt-2.5 flex flex-nowrap items-center justify-between gap-x-3 gap-y-2 sm:mt-6 sm:flex-wrap sm:justify-normal sm:gap-x-4 lg:justify-end">
        {fromPaise > 0 && (
          <p className="text-sm font-semibold whitespace-nowrap text-ink sm:text-body lg:mr-auto">
            Plans from <span className="text-accent-deep tabular-nums">{rupees(fromPaise)}</span>
            <span className="font-medium text-ink-soft"> / {yearly ? "year" : "month"}</span>
          </p>
        )}
        <div className="pub-toggle inline-flex rounded-full border border-line-strong bg-surface p-1" role="group" aria-label="Billing period">
        <button type="button" aria-pressed={!yearly} onClick={() => choose(false)}
          className={`min-h-11 rounded-full px-3.5 py-2 text-note font-semibold transition-colors sm:px-5 sm:text-sm ${!yearly ? "bg-accent text-white" : "text-ink-soft hover:text-ink"}`}>Monthly</button>
        <button type="button" aria-pressed={yearly} onClick={() => choose(true)}
          className={`min-h-11 rounded-full px-3.5 py-2 text-note font-semibold transition-colors sm:px-5 sm:text-sm ${yearly ? "bg-accent text-white" : "text-ink-soft hover:text-ink"}`}>Yearly</button>
      </div></div>

      {/* Jump chips only — no prices here. Each plan's one price block
          is in its row below (price repetition cut, M3). */}
      <ul className="mt-3 hidden gap-1.5 overflow-x-auto pb-1 sm:mt-4 sm:flex sm:flex-wrap sm:overflow-visible sm:pb-0" aria-label="Jump to a service">
        {plans.map((p) => (
          <li key={p.id}>
            <Link href={`#plan-${p.slug}`} className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border border-line-strong bg-surface px-4 text-sm font-semibold text-ink-soft hover:border-accent hover:text-accent-deep">
              {displayPlanName(p.name)}
            </Link>
          </li>
        ))}
      </ul>

      {/* ---------- Plan builder rows ---------- */}
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 sm:mt-8">
        <h2 className="display-md">Choose your services</h2>
        <p className="text-sm text-ink-soft">Add several, or buy one.</p>
      </div>
      <div className="pub-card mt-2.5 p-3 sm:mt-5 sm:p-5">
        <p className="text-sm font-semibold">Start from your goal <span className="hidden font-normal text-ink-soft sm:inline">— we select the matching services; change any of them.</span></p>
        {/* Wrapped rows, every goal visible — nothing hidden behind a
            scroll, so no chevron/fade hint is needed (X-11). Two rows
            at 390px; the compact card padding above keeps the first
            plan's price + buy button in the first viewport. */}
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Choose your goal">
          {GOALS.map(([label, slugs]) => (
            <button key={label} type="button" aria-pressed={goal === label}
              onClick={() => { setGoal(label); setSelected((cur) => [...cur, ...slugs.filter((x) => plans.some((p) => p.slug === x) && !cur.includes(x))]); }}
              className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-2 text-note font-semibold sm:px-3.5 ${goal === label ? "border-accent bg-accent text-white" : "border-line-strong bg-surface text-ink-soft hover:border-accent hover:text-accent-deep"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 sm:mt-6">
        {plans.map((p, i) => {
          const recommended = p.slug === "website";
          return (
            <article key={p.id} id={`plan-${p.slug}`} className={`scroll-mt-24 ${recommended
              ? "pub-band relative my-3 grid gap-3 px-4 py-4 sm:my-4 sm:gap-4 sm:px-7 sm:py-9 md:grid-cols-12 md:gap-6 lg:gap-8"
              : "pub-card pub-card-hover my-3 grid gap-3 px-4 py-4 sm:my-4 sm:gap-4 sm:px-7 sm:py-9 md:grid-cols-12 md:gap-6 lg:gap-8"}`}>
              <div className="max-md:order-1 md:col-span-4">
                <p className="flex flex-wrap items-center gap-3">
                  <span className="numeral text-2xl text-accent sm:text-5xl">{String(i + 1).padStart(2, "0")}</span>
                  {p.slug === popularSlug
                    ? <span className="stamp bg-accent text-white">Most popular</span>
                    : recommended && <span className="stamp text-accent-deep">Recommended start</span>}
                </p>
                <h2 className="display-md mt-2 sm:mt-3">{displayPlanName(p.name)}</h2>
                <p className="mt-1 font-medium text-accent-deep sm:mt-2">{p.tagline}</p>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-soft sm:mt-3">{p.description.replaceAll("a AgentLuice", "an AgentLuice").replaceAll("a AgentLuice", "an AgentLuice").replaceAll("AgentLuice", "AgentLuice")}</p>
              </div>
              <ul className="grid content-start gap-x-6 gap-y-2.5 text-sm leading-relaxed text-ink-soft max-md:order-3 sm:grid-cols-2 md:col-span-5 md:grid-cols-1 md:pt-9 lg:grid-cols-2">
                {p.deliverables.replaceAll("a AgentLuice", "an AgentLuice").replaceAll("a AgentLuice", "an AgentLuice").replaceAll("AgentLuice", "AgentLuice").split("\n").filter(Boolean).map((x) => {
                  const excluded = x.startsWith("Not included:");
                  return (
                    <li key={x} className={`flex gap-2 ${excluded ? "text-ink-faint" : ""}`}>
                      {excluded
                        ? <X size={15} className="mt-0.5 shrink-0 text-danger" aria-hidden />
                        : <Check size={15} className="mt-0.5 shrink-0 text-accent" aria-hidden />}
                      {x}
                    </li>
                  );
                })}
              </ul>
              <div className="min-w-0 max-md:order-2 md:col-span-3 md:pt-7 md:text-right">
                <p>
                  <span className="text-display-sm leading-none font-bold tracking-tight tabular-nums">{rupees(yearly ? p.yearlyPaise : p.monthlyPaise)}</span>{" "}
                  <span className="text-sm text-ink-soft">/ {yearly ? "year" : "month"}</span>
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-faint tabular-nums">
                  {yearly
                    ? `≈ ${monthlyEquivalent(p.yearlyPaise)} / month, billed yearly${p.yearlyPaise < p.monthlyPaise * 12 ? ` · you save ${rupees(p.monthlyPaise * 12 - p.yearlyPaise)} a year` : ""}`
                    : "or yearly — switch above"}
                </p>
                <Link href={planCtaHref(`/checkout?plan=${p.slug}&billing=${yearly ? "YEARLY" : "MONTHLY"}`, signedIn)} className={`${buttonVariants({ size: "md", variant: recommended ? "primary" : "outline" })} mt-3 w-full justify-center sm:mt-5`}>
                  {signedIn ? `Buy only ${displayPlanName(p.name)}` : choosePlanLabel(p.name, signedIn)} <ArrowRight size={15} aria-hidden />
                </Link>
                <button type="button" aria-pressed={selected.includes(p.slug)} onClick={() => toggle(p.slug)}
                  className={`mt-2 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2.5 text-sm font-semibold transition-colors ${selected.includes(p.slug) ? "border-accent bg-accent-soft text-accent-deep" : "border-line-strong bg-surface text-ink hover:border-accent hover:text-accent-deep"}`}>
                  {selected.includes(p.slug) ? <Check size={16} aria-hidden /> : <Plus size={16} aria-hidden />}
                  {selected.includes(p.slug) ? "Selected — tap to remove" : "Add service"}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* ---------- Counter total (sticky) ---------- */}
      <div className={`band-ink mt-8 ${picked.length ? "sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 py-4 sm:min-h-24" : "min-h-24 py-3"} flex items-center rounded-3xl px-4 shadow-[0_24px_48px_-16px_rgba(15,23,42,.55)] sm:px-6`} aria-live="polite">
        {picked.length ? (
          <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-3 max-sm:gap-y-2.5">
            <div className="min-w-0">
              <p className="meta-label max-w-[calc(100vw-3rem)] leading-snug break-words sm:max-w-none" style={{ color: "var(--color-accent-soft)" }}>
                Your selection · {picked.map((p) => p.name).join(" + ")}
              </p>
              <p className="mt-1 text-[2.35rem] leading-none font-bold tracking-tight tabular-nums sm:text-3xl" style={{ color: "var(--color-paper-band)" }}>
                {rupees(total)} <span className="text-sm font-medium text-paper-soft">/ {yearly ? "year" : "month"} total</span>
                {yearly && yearlySaving > 0 && (
                  <span className="ml-2 align-middle text-note font-semibold text-accent-border">saves {rupees(yearlySaving)} a year</span>
                )}
              </p>
              <p className="mt-1.5 hidden max-w-md text-note leading-relaxed text-paper-soft lg:block">
                A premium template, if you pick one, is one-time at publish and is not in this total.
              </p>
            </div>
            <p className="hidden max-w-xs text-note leading-relaxed text-paper-soft lg:block">
              {!signedIn && "Create your account first — your selection stays saved, and you review checkout before paying. "}
              {picked.length > 1
                ? `All ${picked.length} services check out together — one payment, one invoice — and show as Active once bought.`
                : `${displayPlanName(picked[0].name)} shows as Active in your dashboard once bought.`}
            </p>
            <Link href={planCtaHref(`/checkout?plan=${picked[0].slug}&billing=${yearly ? "YEARLY" : "MONTHLY"}${picked.length > 1 ? `&queue=${picked.slice(1).map((p) => p.slug).join(",")}` : ""}`, signedIn)}
              className="ml-auto inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-paper px-6 py-3 text-body font-semibold whitespace-nowrap text-ink transition-colors hover:bg-accent-soft max-sm:w-full sm:min-h-12">
              <span className="sm:hidden">{signedIn ? "Start checkout" : "Create account"}{picked.length > 1 ? ` (${picked.length} services)` : ""}</span>
              <span className="hidden sm:inline">{picked.length > 1
                ? (signedIn ? `Start checkout — ${picked.length} services together` : `Create account — ${picked.length} services together`)
                : (signedIn ? `Start checkout — ${displayPlanName(picked[0].name)}` : `Create account — start with ${displayPlanName(picked[0].name)}`)}</span> <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        ) : (
          <div className="min-w-0">
            <p className="text-sm font-medium sm:text-body">No service selected yet — add one above to see your total.</p>
            <p className="mt-1 text-note leading-relaxed text-paper-soft">Pick a goal at the top, or add a service. Nothing is charged until you review checkout.</p>
          </div>
        )}
      </div>

      {/* ---------- Compare at a glance ---------- */}
      <section className="mt-12 min-w-0" aria-label="Compare plans">
        <div className="flex items-baseline gap-4 border-t border-line-strong pt-5">
          <h2 className="display-md">Compare at a glance</h2>
        </div>
        <div className="mt-3 grid gap-2 sm:hidden">{plans.map((p)=>(<div key={p.id} className="pub-card px-4 py-3"><p className="flex flex-wrap items-center gap-2 text-body font-semibold">{displayPlanName(p.name)}{p.slug === popularSlug && <span className="stamp bg-accent text-white">Most popular</span>}</p><dl className="mt-1.5 grid gap-1 text-note">{MATRIX.map((row)=>(<div key={row.label} className="flex gap-2"><dt className="shrink-0 font-medium text-ink-soft">{row.label}:</dt><dd className="text-ink-soft">{matrixCell(p,row)}</dd></div>))}</dl></div>))}</div>
        <div className="mt-3 hidden max-w-full pub-card overflow-x-auto sm:mt-6 sm:block" tabIndex={0} role="region" aria-label="Compare plans table, scroll sideways to see all plans">
          <table className="w-full min-w-[620px] border-collapse text-left text-note">
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="meta-label sticky left-0 z-10 bg-surface px-5 py-4">Plan</th>
                {plans.map((p) => (
                  <th key={p.id} scope="col" className={`px-4 py-4 align-top ${p.slug === "website" ? "bg-accent-soft/50" : ""}`}>
                    <span className="font-display text-base font-semibold tracking-tight">{displayPlanName(p.name)}</span>
                    {p.slug === popularSlug
                      ? <span className="mt-0.5 block text-micro font-semibold text-accent-deep">Most popular</span>
                      : p.slug === "website" && <span className="mt-0.5 block text-micro font-semibold text-accent-deep">Recommended start</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {/* No price rows: each plan's one price block is in its
                  row above; this table compares inclusions only. */}
              {MATRIX.map((row) => (
                <tr key={row.label} className="border-b border-line last:border-0">
                  <th scope="row" className="px-5 py-3.5 align-top font-medium whitespace-nowrap text-ink-soft">{row.label}</th>
                  {plans.map((p) => (
                    <td key={p.id} className={`px-4 py-3.5 align-top leading-relaxed ${p.slug === "website" ? "bg-accent-soft/50" : "text-ink-soft"}`}>
                      {matrixCell(p, row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-ink-faint">
          Each plan's price is in its row above. Ad spend and message charges, where they apply, are separate and shown before you confirm.
        </p>
      </section>
    </>
  );
}

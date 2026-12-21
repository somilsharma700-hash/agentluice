// Revenue honesty: neither test payments (one-click, no money charged)
// nor seeded demo orders (prisma/demo-seed.ts: testMode=false, but
// paymentRef/idemKey prefixed "demo-seed-" and buyer emails
// demo.*@example.com) ever count as revenue, MRR or paid totals.
// Demo money is reported separately, never labelled "real".
// Pure helpers, unit-tested in scripts/rbac-test.ts.
export type DemoMarkers = {
  paymentRef?: string | null;
  idemKey?: string | null;
  user?: { email?: string | null } | null;
};

export type PaidOrderLike = {
  status: string;
  testMode?: boolean;
  amountPaise: number;
} & DemoMarkers;

export const isDemoEmail = (email?: string | null) => {
  const e = (email ?? "").trim().toLowerCase();
  return e.startsWith("demo.") && e.endsWith("@example.com") && e.length > "demo.@example.com".length;
};

/** ONE record classification for every admin count (doc 149).
 *  - demo: seeded demo data only — demo.*@example.com, demo-seed-*
 *    markers, or a "(Demo)" name marker.
 *  - test: QA/test/deleted accounts on reserved or internal test
 *    domains (@example.com/org/net non-demo, *.test, @test.in,
 *    *.local, @deleted.agentluice.in), test-mode payments, or a
 *    TEST name marker on a lead. A real customer's own domain is
 *    never classified test just for containing "qa"/"test".
 *  - real: everything else.
 *  Counts must be partitioned with these helpers (fetch minimal rows
 *  and classify in JS) so real + demo + test always equals the total
 *  in both toggle modes. Do NOT re-derive with Prisma `NOT: { OR: … }`
 *  over nullable fields (idemKey/paymentRef): SQL three-valued logic
 *  silently drops every NULL-marker row from the "real" side
 *  (measured locally: 162 orders, 14 demo, NOT-demo returned 106,
 *  not 148) — that was the counts-do-not-add-up root cause. */
export type RecordClass = "real" | "demo" | "test";

export const isTestEmail = (email?: string | null) => {
  const e = (email ?? "").trim().toLowerCase();
  if (!e.includes("@") || isDemoEmail(e)) return false;
  const domain = e.slice(e.lastIndexOf("@") + 1);
  return (
    domain === "example.com" || domain === "example.org" || domain === "example.net" ||
    domain === "test.in" || domain.endsWith(".test") || domain.endsWith(".local") ||
    domain === "deleted.agentluice.in"
  );
};

export const classifyEmail = (email?: string | null): RecordClass =>
  isDemoEmail(email) ? "demo" : isTestEmail(email) ? "test" : "real";

const hasDemoMarker = (v?: string | null) => (v ?? "").startsWith("demo-seed-");

export const classifyLead = (l: {
  email?: string | null; idemKey?: string | null; name?: string | null; business?: string | null;
}): RecordClass => {
  if (hasDemoMarker(l.idemKey) || isDemoEmail(l.email) || /\(demo\)/i.test(l.name ?? "")) return "demo";
  if (isTestEmail(l.email) || /^test\b/i.test((l.name ?? "").trim()) || /\btest lead\b/i.test(l.business ?? "")) return "test";
  return "real";
};

export const classifyOrder = (o: DemoMarkers & { testMode?: boolean }): RecordClass => {
  if (hasDemoMarker(o.paymentRef) || hasDemoMarker(o.idemKey) || isDemoEmail(o.user?.email)) return "demo";
  if (o.testMode || isTestEmail(o.user?.email)) return "test";
  return "real";
};

/** Same one classification for the other admin entities (doc 152).
 *  These mirror the inline partitions Overview already used, so the
 *  nav badge, delivery board and CRM breakdowns cannot drift from
 *  the Overview attention counts again. */
export const classifyTicket = (t: { idemKey?: string | null; user?: { email?: string | null } | null }): RecordClass =>
  hasDemoMarker(t.idemKey) || classifyEmail(t.user?.email) === "demo" ? "demo"
  : classifyEmail(t.user?.email) === "test" ? "test" : "real";

export const classifyDomain = (d: { host: string; user?: { email?: string | null } | null }): RecordClass =>
  d.host.startsWith("demo-") || classifyEmail(d.user?.email) === "demo" ? "demo"
  : classifyEmail(d.user?.email) === "test" ? "test" : "real";

export const classifyDeliverable = (d: { title: string; user?: { email?: string | null } | null }): RecordClass =>
  classifyEmail(d.user?.email) === "demo" || /demo/i.test(d.title) ? "demo"
  : classifyEmail(d.user?.email) === "test" ? "test" : "real";

export const classifyTask = (t: { user?: { email?: string | null } | null }): RecordClass =>
  classifyEmail(t.user?.email);

/** Partition rows into real/demo/test in one pass — the three counts
 *  always sum to rows.length, in every toggle mode. */
export function partitionByClass<T>(rows: T[], classify: (row: T) => RecordClass) {
  const out: Record<RecordClass, T[]> = { real: [], demo: [], test: [] };
  for (const r of rows) out[classify(r)].push(r);
  return out;
}

export const classNote = (demo: number, test: number, verb: "excluded" | "included") => {
  const parts = [
    ...(demo > 0 ? [`${demo} demo`] : []),
    ...(test > 0 ? [`${test} test/QA`] : []),
  ];
  return parts.length ? ` · ${parts.join(" + ")} ${verb}` : "";
};

/** Human labels for raw slugs/values shown in admin lists (doc 149). */
const SERVICE_LABEL: Record<string, string> = {
  website: "Website", whatsapp: "WhatsApp", social: "Social Media",
  ads: "Ads", geo: "GEO / AI", general: "General",
};
export const serviceLabel = (v?: string | null) => {
  const raw = (v ?? "").trim();
  if (!raw) return "General";
  return SERVICE_LABEL[raw.toLowerCase()] ??
    raw.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
};
/** Lead interest may be a slug ("geo") or already a label ("Social Media"). */
export const interestLabel = serviceLabel;

/** Assignee is stored as a staff email or "Team"; never show a raw email. */
export const assigneeLabel = (v?: string | null) => {
  const raw = (v ?? "").trim();
  if (!raw) return "";
  if (!raw.includes("@")) return raw;
  const local = raw.split("@")[0].replace(/[._-]+/g, " ").trim();
  return local.replace(/\b\w/g, (c) => c.toUpperCase()) || "Team";
};

const EVENT_LABEL: Record<string, string> = {
  signup: "New signup", inquiry: "New enquiry", order: "Order placed",
  payment: "Payment received", publish: "Website published", support: "Support ticket",
  pageview: "Page view", login: "Signed in", "mfa-login-ok": "Signed in",
  "login-failed": "Failed sign-in", "mfa-login-failed": "Failed sign-in",
};
export const eventLabel = (v?: string | null) => {
  const raw = (v ?? "").trim();
  return EVENT_LABEL[raw] ??
    raw.replaceAll("-", " ").replaceAll("_", " ").replace(/^\w/, (c) => c.toUpperCase());
};

/** True for seeded demo orders, by any of the seed's markers. Callers
 *  must select paymentRef/idemKey/user.email for this to see demo rows;
 *  the fields are optional so older callers still compile. */
export const isDemoOrder = (o: DemoMarkers) =>
  (o.paymentRef ?? "").startsWith("demo-seed-") ||
  (o.idemKey ?? "").startsWith("demo-seed-") ||
  isDemoEmail(o.user?.email);

export const isRealPaid = (o: PaidOrderLike) =>
  o.status === "PAID" && classifyOrder(o) === "real";

/** Paid demo orders. Classification is one bucket per order
 *  (classifyOrder checks demo markers first), so a demo order paid in
 *  test mode is demo — never real, and never dropped from every
 *  bucket. real + demo + test paid totals always sum to all paid. */
export const isDemoPaid = (o: PaidOrderLike) =>
  o.status === "PAID" && classifyOrder(o) === "demo";

export const realPaidTotal = (orders: PaidOrderLike[]) =>
  orders.filter(isRealPaid).reduce((s, o) => s + o.amountPaise, 0);

export const demoPaidTotal = (orders: PaidOrderLike[]) =>
  orders.filter(isDemoPaid).reduce((s, o) => s + o.amountPaise, 0);

export const testPaidTotal = (orders: PaidOrderLike[]) =>
  orders.filter((o) => o.status === "PAID" && classifyOrder(o) === "test").reduce((s, o) => s + o.amountPaise, 0);

export type SubLike = {
  billing: string;
  plan: { monthlyPaise: number; yearlyPaise: number };
  order?: ({ status: string; testMode: boolean } & DemoMarkers) | null;
  user?: { email?: string | null } | null;
};

/** A subscription counts toward MRR only if the order that activated
 *  its current period was really paid (not test, not demo seed). */
export const isRealPaidSub = (s: SubLike) =>
  Boolean(
    s.order &&
      s.order.status === "PAID" &&
      !s.order.testMode &&
      !isDemoOrder(s.order) &&
      classifyEmail(s.user?.email) === "real",
  );

export const isDemoPaidSub = (s: SubLike) =>
  Boolean(
    s.order &&
      s.order.status === "PAID" &&
      !s.order.testMode &&
      (isDemoOrder(s.order) || isDemoEmail(s.user?.email)),
  );

const monthlyPaiseOf = (s: SubLike) =>
  s.billing === "YEARLY" ? Math.round(s.plan.yearlyPaise / 12) : s.plan.monthlyPaise;

export const mrrPaise = (subs: SubLike[]) =>
  subs.filter(isRealPaidSub).reduce((sum, s) => sum + monthlyPaiseOf(s), 0);

/** Monthly value of demo-seed subscriptions, shown only as an
 *  "excluded" note next to MRR — never added into it. */
export const demoMrrPaise = (subs: SubLike[]) =>
  subs.filter(isDemoPaidSub).reduce((sum, s) => sum + monthlyPaiseOf(s), 0);

/** Paid total over the records screens show: PAID and not a
 *  test-mode payment. This is the Analytics revenue definition;
 *  Overview uses the same one so the two screens cannot disagree.
 *  Test-mode money is never revenue, in any mode. */
export const paidTotal = (orders: PaidOrderLike[]) =>
  orders.filter((o) => o.status === "PAID" && !o.testMode)
    .reduce((sum, o) => sum + o.amountPaise, 0);

/** Subscription activated by a paid, non-test-mode order. */
export const isPaidSub = (s: SubLike) =>
  Boolean(s.order && s.order.status === "PAID" && !s.order.testMode);

/** MRR over paid, non-test-mode subscriptions (visible-record rule,
 *  same basis as Analytics active subscriptions). */
export const paidMrrPaise = (subs: SubLike[]) =>
  subs.filter(isPaidSub).reduce((sum, s) => sum + monthlyPaiseOf(s), 0);

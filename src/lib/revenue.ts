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

const isDemoEmail = (email?: string | null) => {
  const e = (email ?? "").trim().toLowerCase();
  return e.startsWith("demo.") && e.endsWith("@example.com") && e.length > "demo.@example.com".length;
};

/** True for seeded demo orders, by any of the seed's markers. Callers
 *  must select paymentRef/idemKey/user.email for this to see demo rows;
 *  the fields are optional so older callers still compile. */
export const isDemoOrder = (o: DemoMarkers) =>
  (o.paymentRef ?? "").startsWith("demo-seed-") ||
  (o.idemKey ?? "").startsWith("demo-seed-") ||
  isDemoEmail(o.user?.email);

export const isRealPaid = (o: PaidOrderLike) =>
  o.status === "PAID" && !o.testMode && !isDemoOrder(o);

/** Paid demo orders (test-mode rows stay in the test bucket, so the
 *  real / demo / test partitions never double-count). */
export const isDemoPaid = (o: PaidOrderLike) =>
  o.status === "PAID" && !o.testMode && isDemoOrder(o);

export const realPaidTotal = (orders: PaidOrderLike[]) =>
  orders.filter(isRealPaid).reduce((s, o) => s + o.amountPaise, 0);

export const demoPaidTotal = (orders: PaidOrderLike[]) =>
  orders.filter(isDemoPaid).reduce((s, o) => s + o.amountPaise, 0);

export const testPaidTotal = (orders: PaidOrderLike[]) =>
  orders.filter((o) => o.status === "PAID" && o.testMode).reduce((s, o) => s + o.amountPaise, 0);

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
      !isDemoEmail(s.user?.email),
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

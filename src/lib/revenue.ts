// Revenue honesty: test payments (one-click, no money charged) never
// count as revenue, MRR or paid totals. Pure helpers, unit-tested in
// scripts/rbac-test.ts.
export type PaidOrderLike = { status: string; testMode?: boolean; amountPaise: number };

export const isRealPaid = (o: PaidOrderLike) => o.status === "PAID" && !o.testMode;

export const realPaidTotal = (orders: PaidOrderLike[]) =>
  orders.filter(isRealPaid).reduce((s, o) => s + o.amountPaise, 0);

export const testPaidTotal = (orders: PaidOrderLike[]) =>
  orders.filter((o) => o.status === "PAID" && o.testMode).reduce((s, o) => s + o.amountPaise, 0);

export type SubLike = {
  billing: string;
  plan: { monthlyPaise: number; yearlyPaise: number };
  order?: { status: string; testMode: boolean } | null;
};

/** A subscription counts toward MRR only if the order that activated
 *  its current period was really paid (not a test payment). */
export const isRealPaidSub = (s: SubLike) =>
  Boolean(s.order && s.order.status === "PAID" && !s.order.testMode);

export const mrrPaise = (subs: SubLike[]) =>
  subs.filter(isRealPaidSub).reduce(
    (sum, s) => sum + (s.billing === "YEARLY" ? Math.round(s.plan.yearlyPaise / 12) : s.plan.monthlyPaise), 0);

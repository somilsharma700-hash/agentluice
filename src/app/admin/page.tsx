import { db } from "@/lib/db";
import { inr } from "@/lib/core";
export const dynamic = "force-dynamic";
export default async function AdminHome() {
  const [clients, orders, paid, inquiries, tasks, domains, subs] = await Promise.all([
    db.user.count({ where: { role: "CLIENT" } }),
    db.order.count(),
    db.order.aggregate({ where: { status: "PAID" }, _sum: { totalPaise: true } }),
    db.inquiry.count({ where: { status: "NEW" } }),
    db.deliveryTask.count({ where: { status: { not: "DONE" } } }),
    db.domain.count({ where: { status: "PENDING" } }),
    db.subscription.count({ where: { currentPeriodEnd: { gt: new Date() } } }),
  ]);
  const cards = [
    ["Clients", clients], ["Chalu subscriptions", subs], ["Orders", orders],
    ["Paid total", inr(paid._sum.totalPaise ?? 0)], ["Nayi poochtaachh", inquiries],
    ["Pending kaam", tasks], ["Domain queue", domains],
  ];
  return (
    <div className="mt-6">
      <h1 className="font-display text-3xl font-black">Overview</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="receipt rounded-xl p-5">
            <p className="text-sm font-bold text-ink-soft">{label}</p>
            <p className="mt-1 font-display text-3xl font-black">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

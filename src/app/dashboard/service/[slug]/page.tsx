
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, Card, buttonVariants } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{slug:string}> }){
  const user = await requireUser(); const { slug } = await params;
  const plan = await db.plan.findUnique({ where: { slug } });
  if (!plan) notFound();
  const [sub, task] = await Promise.all([
    db.subscription.findUnique({ where: { userId_planId: { userId: user.id, planId: plan!.id } } }),
    db.serviceTask.findFirst({ where: { userId: user.id, service: slug }, orderBy: { updatedAt: "desc" } }),
  ]);
  const active = sub?.status === "ACTIVE" && sub.currentPeriodEnd > new Date();
  return (<div><h1 className="font-display text-3xl font-medium tracking-tight">{plan!.name}</h1>
    <p className="mt-2 flex items-center gap-2 text-ink-soft">{active ? <Badge tone="verified">Active</Badge> : <Badge>Inactive</Badge>} {plan!.tagline}</p>
    <Card className="mt-6 p-6">
      {active ? (<>
        <h2 className="font-display text-xl font-semibold">Service status</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">Status: <strong className="text-ink">{(task?.status || "SETUP").replaceAll("_"," ").toLowerCase()}</strong>. {task?.note || "Our team is setting this up and will update the status here."}</p>
        <p className="mt-2 text-sm text-ink-soft">{sub!.billing === "YEARLY" ? "Yearly" : "Monthly"} plan · renews {sub!.currentPeriodEnd.toLocaleDateString("en-IN")}.</p>
        <Link href="/dashboard/support" className={`${buttonVariants({variant:"outline",size:"sm"})} mt-4`}>Message our team</Link>
      </>) : (<>
        <h2 className="font-display text-xl font-semibold">Not purchased yet</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{plan!.description}</p>
        <Link href={`/checkout?plan=${plan!.slug}&billing=MONTHLY`} className={`${buttonVariants({size:"md"})} mt-4`}>Upgrade to {plan!.name}</Link>
      </>)}
    </Card></div>);
}

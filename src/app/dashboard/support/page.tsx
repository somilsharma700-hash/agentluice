
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { supportAction } from "@/lib/pdf-actions";
import { Badge, Card, Notice, inputCls, btnCls } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string,string>> }){
  const user = await requireUser(); const sp = await searchParams;
  const tickets = await db.supportTicket.findMany({ where: { userId: user.id }, orderBy: { updatedAt: "desc" }, include: { replies: true } });
  return (<div><h1 className="font-display text-3xl font-medium tracking-tight">Support</h1>
    <p className="mt-1.5 text-ink-soft">Message our team. Replies appear here.</p>
    <div className="mt-4 space-y-3">{sp.error && <Notice tone="err">{sp.error}</Notice>}{sp.notice && <Notice>{sp.notice}</Notice>}</div>
    <Card className="mt-6 p-6"><form action={supportAction} className="space-y-4">
      <div><label htmlFor="sup-sub" className="block text-sm font-semibold">Subject</label><input id="sup-sub" name="subject" required className={`${inputCls} mt-1.5`} /></div>
      <div><label htmlFor="sup-body" className="block text-sm font-semibold">Message</label><textarea id="sup-body" name="body" rows={4} required className={`${inputCls} mt-1.5`} /></div>
      <button className={btnCls}>Send to our team</button></form></Card>
    <div className="mt-6 space-y-3">{tickets.map(t=>(<Card key={t.id} className="p-5"><p className="flex flex-wrap items-center gap-2 font-semibold">{t.subject} <Badge>{t.status}</Badge></p><p className="mt-2 text-sm text-ink-soft">{t.body}</p>{t.replies.map(r=>(<p key={r.id} className="mt-3 rounded-md bg-accent-soft px-3 py-2 text-sm text-accent-deep"><strong>{r.authorRole === "ADMIN" ? "Louis Agent team" : "You"}:</strong> {r.body}</p>))}</Card>))}</div>
  </div>);
}

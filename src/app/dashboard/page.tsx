import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { createWorkspaceAction } from "@/lib/actions";
import { Notice, inputCls, btnCls } from "@/components/ui";
import { sufficiency } from "@/lib/consultant";

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const workspaces = await db.workspace.findMany({
    where: { ownerId: user.id }, orderBy: { updatedAt: "desc" },
    include: { facts: true, _count: { select: { messages: true } } },
  });
  return (
    <div className="py-8">
      <h1 className="font-display text-3xl font-black">Namaste, {user.name.split(" ")[0]}</h1>
      <p className="mt-1 text-ink-soft">Tumhare business ideas yahan hain. Har idea ki apni baat-cheet aur brief hai.</p>
      <div className="mt-4 space-y-3">
        {sp.error && <Notice tone="err">{sp.error}</Notice>}
        {sp.ticket && <Notice>Support ticket ban gaya hai. Jawab yahin milega.</Notice>}
      </div>

      <form action={createWorkspaceAction} className="receipt mt-6 space-y-3 rounded-xl p-5">
        <h2 className="font-display text-xl font-black">Naya idea shuru karo</h2>
        <input name="title" required maxLength={120} className={inputCls} placeholder="Idea ka naam — jaise: Jaipur clothing brand" />
        <textarea name="idea" rows={3} maxLength={1000} className={inputCls} placeholder="Ek-do line me idea batao. Consultant phir sawal poochega." />
        <button className={btnCls}>Idea banao aur baat shuru karo</button>
      </form>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {workspaces.map((ws) => (
          <Link key={ws.id} href={`/dashboard/w/${ws.id}`} className="receipt block rounded-xl p-5 hover:ring-2 hover:ring-teal-deep/40">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-lg font-black">{ws.title}</h3>
              {ws.status === "ARCHIVED" && <span className="rounded bg-ink/10 px-2 py-0.5 text-xs font-bold">Archive</span>}
            </div>
            <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{ws.ideaSummary || "Idea abhi likhna baki hai"}</p>
            <div className="mt-3 h-2 rounded bg-paper-deep">
              <div className="h-2 rounded bg-teal-deep" style={{ width: `${Math.round(sufficiency(ws.facts) * 100)}%` }} />
            </div>
            <p className="mt-1 text-xs font-semibold text-ink-soft">
              Jaankari {Math.round(sufficiency(ws.facts) * 100)}% · {ws._count.messages} messages
            </p>
          </Link>
        ))}
        {workspaces.length === 0 && <p className="text-ink-soft">Abhi koi idea nahi hai. Upar se pehla banao.</p>}
      </div>
    </div>
  );
}

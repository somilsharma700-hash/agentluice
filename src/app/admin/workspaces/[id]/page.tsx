import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { EvidenceBadge } from "@/components/ui";

export default async function AdminWorkspaceDetail({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<Record<string, string>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  if (!sp.purpose) redirect("/admin/workspaces?error=" + encodeURIComponent("Pehle purpose likh kar aao."));
  const ws = await db.workspace.findUnique({
    where: { id },
    include: { owner: { select: { email: true } }, messages: { orderBy: { createdAt: "asc" } }, facts: true },
  });
  if (!ws) notFound();
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-black">{ws.title}</h1>
      <p className="text-sm text-ink-soft">Owner: {ws.owner.email} · Purpose: {sp.purpose} (audit me record ho gaya)</p>
      <h2 className="mt-6 font-black">Memory facts</h2>
      <ul className="mt-2 space-y-1 text-sm">
        {ws.facts.map((f) => <li key={f.id}>{f.label}: {f.value} <EvidenceBadge value={f.evidence} /></li>)}
      </ul>
      <h2 className="mt-6 font-black">Messages</h2>
      <div className="mt-2 space-y-2">
        {ws.messages.map((m) => (
          <p key={m.id} className="whitespace-pre-wrap rounded-lg border border-line bg-white px-3 py-2 text-sm">
            <strong>{m.role}:</strong> {m.content}
          </p>
        ))}
      </div>
    </div>
  );
}

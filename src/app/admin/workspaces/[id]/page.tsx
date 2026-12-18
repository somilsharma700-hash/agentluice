import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowLeft } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin, hashToken, ADMIN_GRANT_COOKIE } from "@/lib/auth";
import { EvidenceBadge, Card, Badge } from "@/components/ui";

// Purpose-bound content access: this page renders ONLY with a valid,
// unexpired grant bound to this admin + this workspace, created together
// with its audit-log row by adminViewWorkspaceAction. A fabricated
// ?purpose= in the URL does nothing — purpose never travels in a URL.
export default async function AdminWorkspaceDetail({ params }: {
  params: Promise<{ id: string }>;
}) {
  const admin = await requireAdmin();
  const { id } = await params;
  const jar = await cookies();
  const token = jar.get(ADMIN_GRANT_COOKIE)?.value;
  const grant = token
    ? await db.adminAccessGrant.findUnique({ where: { tokenHash: hashToken(token) } })
    : null;
  if (!grant || grant.adminId !== admin.id || grant.workspaceId !== id || grant.expiresAt < new Date()) {
    redirect("/admin/workspaces?error=" + encodeURIComponent("Record a purpose first — content opens only through a short-lived, audit-logged access grant."));
  }
  const ws = await db.workspace.findUnique({
    where: { id },
    include: { owner: { select: { email: true } }, messages: { orderBy: { createdAt: "asc" } }, facts: true },
  });
  if (!ws) notFound();
  return (
    <div>
      <Link href="/admin/workspaces" className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-accent-deep">
        <ArrowLeft size={15} aria-hidden /> All workspaces
      </Link>
      <h1 className="mt-2 font-display text-3xl font-medium tracking-tight">{ws.title}</h1>
      <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
        <span>Owner: {ws.owner.email}</span>
        <span aria-hidden>·</span>
        <span>Purpose: {grant.purpose}</span>
        <Badge tone="inferred">
          Access recorded in audit log · grant expires {grant.expiresAt.toLocaleTimeString("en-IN")}
        </Badge>
      </p>

      <Card className="mt-6 p-5">
        <h2 className="font-display text-xl font-semibold">Memory facts</h2>
        {ws.facts.length === 0 ? (
          <p className="mt-2 text-sm text-ink-soft">No facts recorded yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line text-sm">
            {ws.facts.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                <span className="w-32 font-semibold">{f.label}</span>
                <span className="flex-1">{f.value}</span>
                <EvidenceBadge value={f.evidence} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="mt-6 p-5">
        <h2 className="font-display text-xl font-semibold">Messages</h2>
        {ws.messages.length === 0 ? (
          <p className="mt-2 text-sm text-ink-soft">No messages yet.</p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {ws.messages.map((m) => (
              <div key={m.id} className="rounded-md border border-line bg-paper px-3.5 py-2.5 text-sm">
                <p className="mb-0.5 font-mono text-[10px] font-semibold tracking-widest text-accent uppercase">{m.role}</p>
                <p className="whitespace-pre-wrap">{m.content}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

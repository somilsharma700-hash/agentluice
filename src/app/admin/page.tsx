import Link from "next/link";
import { Activity, Database, FlaskConical, ShieldCheck } from "lucide-react";
import { db } from "@/lib/db";
import { aiConfigured, activeConfig, COST_ESTIMATE_NOTE } from "@/lib/ai";
import { requireAdmin } from "@/lib/auth";
import { overviewMetrics, userRows, rupees } from "@/lib/admin-metrics";
import { Card, Badge, Table, Th, Td } from "@/components/ui";

function Stat({ value, label, sub }: { value: React.ReactNode; label: string; sub?: React.ReactNode }) {
  return (
    <Card className="p-4">
      <p className="font-display text-3xl font-medium">{value}</p>
      <p className="mt-0.5 text-sm font-medium">{label}</p>
      {sub && <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{sub}</p>}
    </Card>
  );
}

export default async function AdminHome() {
  await requireAdmin();
  let m: Awaited<ReturnType<typeof overviewMetrics>> | null = null;
  try {
    m = await overviewMetrics();
  } catch {
    m = null;
  }
  const live = aiConfigured();
  const previewDb = (process.env.DATABASE_URL ?? "").startsWith("file:/tmp/");
  const cfg = m ? await activeConfig().catch(() => null) : null;
  const [failed, latestCalls, recentUsers] = m
    ? await Promise.all([
        db.aiCallLog.findMany({
          where: { status: { in: ["FAILED", "BLOCKED_CAP"] } },
          orderBy: { createdAt: "desc" }, take: 20,
          include: { user: { select: { email: true } }, workspace: { select: { title: true } } },
        }),
        db.aiCallLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
        db.user.findMany({
          orderBy: { createdAt: "desc" }, take: 10,
          select: { id: true, name: true, email: true, role: true, disabled: true, createdAt: true },
        }),
      ])
    : [[], [], []];
  const rows = m ? await userRows(recentUsers) : [];
  const pct = (n: number) => (m && m.users > 0 ? `${Math.round((n / m.users) * 100)}% of users` : "no users yet");

  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-medium tracking-tight">Overview</h1>
      <p className="mt-1.5 flex flex-wrap items-center gap-2 text-ink-soft">
        {live ? (
          <>Live AI is connected. Every number below is computed from records in this database — nothing is estimated except the stored per-call cost.</>
        ) : (
          <>
            <Badge tone="inferred"><FlaskConical size={12} aria-hidden /> Test mode</Badge>
            No live AI is connected — the labelled fallback is running, so estimated AI cost is ₹0.
            Metrics still count real records (signups, workspaces, briefs, tickets).
          </>
        )}
      </p>

      {!m ? (
        <Card className="mt-6 p-5">
          <h2 className="font-display text-xl font-semibold">Database unreachable</h2>
          <p className="mt-2 text-sm text-ink-soft">
            Metrics could not be read. Check the database connection before trusting any number here.
          </p>
        </Card>
      ) : (
        <>
          <h2 className="mt-8 font-mono text-[11px] font-semibold tracking-[0.18em] text-accent uppercase">Activity counts</h2>
          <div className="mt-3 grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat value={m.users} label="Signups (users)" sub={`${m.signups7d} in the last 7 days`} />
            <Stat value={m.activated} label="Activated — ≥1 workspace" sub={pct(m.activated)} />
            <Stat value={m.withBrief} label="Reached a brief — ≥1 brief" sub={pct(m.withBrief)} />
            <Stat value={m.returning} label="Returning users" sub="Definition in the footnote below" />
            <Stat value={m.briefs} label="Briefs generated" sub={`${m.briefVersions} saved versions in total`} />
            <Stat
              value={m.avgInformation === null ? "—" : `${m.avgInformation}%`}
              label="Avg. brief information"
              sub={m.avgInformation === null ? "No briefs yet" : "Core facts known, averaged over workspaces with a brief"}
            />
            <Stat value={`${m.ticketsOpen} / ${m.ticketsTotal}`} label="Support tickets open / total" />
            <Stat
              value={`${m.feedbackHelpful} / ${m.feedbackTotal}`}
              label="Feedback helpful / total"
              sub={<Link href="/admin/feedback" className="font-medium text-accent-deep underline">Read feedback</Link>}
            />
          </div>
          <p className="mt-3 max-w-3xl text-xs leading-relaxed text-ink-soft">
            How these are counted, honestly: activation = users who own at least one workspace;
            “reached a brief” = users owning at least one workspace with a generated brief;
            returning = users with conversation messages on more than one calendar day (UTC)
            — owning several workspaces in one sitting does not count. Brief information is the same core-facts percentage
            users see — it measures how much is known, not idea quality.
          </p>

          <Card className="mt-6 p-5">
            <h2 className="font-display text-xl font-semibold">AI usage and estimated cost</h2>
            <p className="mt-2.5 text-sm">
              AI calls: <strong className="font-mono">{m.aiCalls}</strong> · Tokens in:{" "}
              <strong className="font-mono">{m.tokensIn}</strong> · Tokens out:{" "}
              <strong className="font-mono">{m.tokensOut}</strong> · Estimated cost:{" "}
              <strong className="font-mono">≈{rupees(m.costMicroPaise)}</strong> · Estimated cost per brief:{" "}
              <strong className="font-mono">{m.costPerBriefMicroPaise === null ? "— (no briefs yet)" : `≈${rupees(m.costPerBriefMicroPaise)}`}</strong>
            </p>
            {m.byKindStatus.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {m.byKindStatus.map((g) => (
                  <li key={g.label}><Badge>{g.label}: {g.count}</Badge></li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs leading-relaxed text-ink-soft">
              Totals aggregate the whole AiCallLog. {COST_ESTIMATE_NOTE}
              Estimated cost per brief divides total estimated cost by briefs generated —
              it includes users who never made a brief, so read it as a rough operator
              figure, not a unit price.
            </p>
          </Card>

          <Card className="mt-6 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold">Users — latest signups</h2>
              <Link href="/admin/users" className="text-sm font-medium text-accent-deep underline">All users, searchable</Link>
            </div>
            <div className="mt-3">
              <Table>
                <thead>
                  <tr>
                    <Th>User</Th><Th>Workspaces</Th><Th>Briefs</Th><Th>AI calls</Th>
                    <Th>Tokens</Th><Th>Est. cost</Th><Th>Last active</Th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((u) => (
                    <tr key={u.id}>
                      <Td>
                        <p className="font-semibold">{u.name} {u.role === "ADMIN" && <Badge tone="ink">ADMIN</Badge>}</p>
                        <p className="text-xs text-ink-soft">{u.email}</p>
                      </Td>
                      <Td className="font-mono text-xs">{u.workspaces}</Td>
                      <Td className="font-mono text-xs">{u.briefs}</Td>
                      <Td className="font-mono text-xs">{u.aiCalls}</Td>
                      <Td className="font-mono text-xs">{u.tokens}</Td>
                      <Td className="font-mono text-xs">≈{rupees(u.costMicroPaise)}</Td>
                      <Td className="whitespace-nowrap">{u.lastActive.toLocaleDateString("en-IN")}</Td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr><Td colSpan={7} className="text-ink-soft">No users yet.</Td></tr>
                  )}
                </tbody>
              </Table>
            </div>
            <p className="mt-3 text-xs text-ink-soft">
              Last active = the latest of signup, workspace update, conversation message, or AI call.
            </p>
          </Card>

          <Card className="mt-6 p-5">
            <h2 className="font-display text-xl font-semibold">
              Failed AI requests <span className="text-base font-normal text-ink-soft">({m.failedCount} failed or cap-blocked in total)</span>
            </h2>
            {failed.length === 0 ? (
              <p className="mt-2 text-sm text-ink-soft">No failed or blocked calls in the log.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line text-sm">
                {failed.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                    <span className="font-mono text-xs text-ink-soft">{c.createdAt.toLocaleString("en-IN")}</span>
                    <span className="font-medium">{c.kind}</span>
                    <Badge tone="unknown">{c.status}</Badge>
                    <span className="text-ink-soft">{c.user.email}{c.workspace ? ` · ${c.workspace.title}` : ""}</span>
                    {c.error && <span className="text-ink-soft">{c.error}</span>}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs leading-relaxed text-ink-soft">
              From AiCallLog records with status FAILED or BLOCKED_CAP, newest first (latest 20).
              A failed live call falls back to a labelled reply for the user — it is never silent.
            </p>
          </Card>

          <Card className="mt-6 p-5">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
              <Activity size={18} className="text-accent" aria-hidden /> System health
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm leading-relaxed">
              <li className="flex flex-wrap items-center gap-2">
                <Database size={15} className="text-accent" aria-hidden />
                Database: <Badge tone="verified">Reachable</Badge>
                <span className="text-ink-soft">
                  {m.users} users · {m.workspaces} workspaces · {m.messages} messages · {m.briefs} briefs ·{" "}
                  {m.ticketsTotal} tickets · {m.feedbackTotal} feedback · {m.auditEntries} audit entries
                </span>
              </li>
              <li className="flex flex-wrap items-center gap-2">
                <FlaskConical size={15} className="text-accent" aria-hidden />
                AI: {live
                  ? <Badge tone="verified">Live provider configured</Badge>
                  : <Badge tone="inferred">Test mode — labelled fallback, no live AI</Badge>}
                {cfg && (
                  <span className="text-ink-soft">
                    Prompt v{cfg.version} · model {cfg.model} · caps {cfg.dailyUserCap}/user/day, {cfg.dailyWorkspaceCap}/workspace/day
                  </span>
                )}
              </li>
              <li className="flex flex-wrap items-center gap-2">
                <ShieldCheck size={15} className="text-accent" aria-hidden />
                Private content: <span className="text-ink-soft">
                  admin views show metadata only; reading a conversation needs a
                  short-lived purpose-bound grant, audit-logged before content opens.
                  Nothing here broadens that.
                </span>
              </li>
              {previewDb && (
                <li className="rounded-md border border-marigold/40 bg-[#f6ecd4] px-3.5 py-2.5 font-medium text-marigold">
                  Preview data warning: this deployment runs on a copied preview database.
                  Records here may reset on redeploy or cold start — do not treat these numbers
                  as production figures.
                </li>
              )}
            </ul>
          </Card>

          <Card className="mt-6 p-5">
            <h2 className="font-display text-xl font-semibold">Latest AI calls</h2>
            <div className="mt-3">
              <Table>
                <thead>
                  <tr><Th>Time</Th><Th>Kind</Th><Th>Model</Th><Th>Tokens</Th><Th>Est. cost ₹</Th><Th>Status</Th></tr>
                </thead>
                <tbody>
                  {latestCalls.map((c) => (
                    <tr key={c.id}>
                      <Td className="font-mono text-xs whitespace-nowrap">{c.createdAt.toLocaleString("en-IN")}</Td>
                      <Td>{c.kind}</Td>
                      <Td>{c.model} <span className="text-ink-soft">(prompt v{c.promptVersion})</span></Td>
                      <Td className="font-mono text-xs">{c.tokensIn}+{c.tokensOut}</Td>
                      <Td className="font-mono text-xs">{(c.costMicroPaise / 100000).toFixed(3)}</Td>
                      <Td><Badge tone={c.status === "SUCCESS" ? "verified" : "unknown"}>{c.status}</Badge></Td>
                    </tr>
                  ))}
                  {latestCalls.length === 0 && (
                    <tr><Td colSpan={6} className="text-ink-soft">No AI calls logged yet.</Td></tr>
                  )}
                </tbody>
              </Table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

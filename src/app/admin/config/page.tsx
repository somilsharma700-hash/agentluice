import { FlaskConical, History } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { savePromptConfigAction, rollbackPromptConfigAction } from "@/lib/actions";
import { Notice, inputCls, btnCls, btnGhost, Card, Badge } from "@/components/ui";
import { aiConfigured } from "@/lib/ai";

export default async function AdminConfig({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const configs = await db.promptConfig.findMany({ orderBy: { version: "desc" } });
  const active = configs.find((c) => c.active) ?? configs[0];
  const live = aiConfigured();
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-medium tracking-tight">AI prompt &amp; model config</h1>
      <p className="mt-1.5 flex flex-wrap items-center gap-2 leading-relaxed text-ink-soft">
        {live ? (
          <>AI_API_KEY is set — live AI will run with the active version below.</>
        ) : (
          <>
            <Badge tone="inferred"><FlaskConical size={12} aria-hidden /> Test mode</Badge>
            AI_API_KEY is not set, so the labelled fallback is running. Setting the key in
            the server environment switches live AI on.
          </>
        )}
      </p>
      <div className="mt-4 space-y-3">
        {sp.saved && <Notice>New config version saved. The change is recorded in the audit log.</Notice>}
        {sp.rolled && <Notice>Earlier version restored as active. The change is recorded in the audit log.</Notice>}
      </div>

      <Card className="mt-5">
        <form action={savePromptConfigAction} className="space-y-4 p-6">
          <div>
            <label htmlFor="cfg-prompt" className="block text-sm font-semibold">System prompt</label>
            <textarea id="cfg-prompt" name="systemPrompt" rows={5} defaultValue={active?.systemPrompt} className={`${inputCls} mt-1.5 font-mono text-sm leading-relaxed`} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="cfg-model" className="block text-sm font-semibold">Model</label>
              <input id="cfg-model" name="model" defaultValue={active?.model} className={`${inputCls} mt-1.5`} />
            </div>
            <div>
              <label htmlFor="cfg-temp" className="block text-sm font-semibold">Temperature</label>
              <input id="cfg-temp" name="temperature" type="number" step="0.1" min="0" max="2" defaultValue={active?.temperature} className={`${inputCls} mt-1.5`} />
            </div>
            <div>
              <label htmlFor="cfg-user-cap" className="block text-sm font-semibold">Daily limit — per user</label>
              <input id="cfg-user-cap" name="dailyUserCap" type="number" min="1" defaultValue={active?.dailyUserCap} className={`${inputCls} mt-1.5`} />
            </div>
            <div>
              <label htmlFor="cfg-ws-cap" className="block text-sm font-semibold">Daily limit — per workspace</label>
              <input id="cfg-ws-cap" name="dailyWorkspaceCap" type="number" min="1" defaultValue={active?.dailyWorkspaceCap} className={`${inputCls} mt-1.5`} />
            </div>
            <div>
              <label htmlFor="cfg-max-tokens" className="block text-sm font-semibold">Max tokens</label>
              <input id="cfg-max-tokens" name="maxTokens" type="number" min="100" max="4000" defaultValue={active?.maxTokens} className={`${inputCls} mt-1.5`} />
            </div>
          </div>
          <button className={btnCls}>Save as new version</button>
          <p className="text-xs leading-relaxed text-ink-soft">
            Saving never edits history: it creates a new version and makes it active.
            Earlier versions stay available for rollback below.
          </p>
        </form>
      </Card>

      <h2 className="mt-8 flex items-center gap-2 font-display text-xl font-semibold">
        <History size={17} className="text-accent" aria-hidden /> Versions
      </h2>
      <ul className="mt-3 space-y-2.5 text-sm">
        {configs.map((c) => (
          <li key={c.id}>
            <Card className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3.5">
              <span className="font-mono text-xs font-semibold">v{c.version}{c.active ? " (active)" : ""}</span>
              {c.active && <Badge tone="verified">Active</Badge>}
              <span className="text-ink-soft">
                {c.model} · daily caps {c.dailyUserCap}/{c.dailyWorkspaceCap} · {c.createdBy} · {c.createdAt.toLocaleString("en-IN")}
              </span>
              {!c.active && (
                <form action={rollbackPromptConfigAction} className="ml-auto">
                  <input type="hidden" name="version" value={c.version} />
                  <button className={btnGhost}>Restore this version</button>
                </form>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

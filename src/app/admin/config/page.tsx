import { db } from "@/lib/db";
import { savePromptConfigAction, rollbackPromptConfigAction } from "@/lib/actions";
import { Notice, inputCls, btnCls, btnGhost } from "@/components/ui";
import { aiConfigured } from "@/lib/ai";

export default async function AdminConfig({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const configs = await db.promptConfig.findMany({ orderBy: { version: "desc" } });
  const active = configs.find((c) => c.active) ?? configs[0];
  return (
    <div>
      <h1 className="mt-6 font-display text-3xl font-black">AI Prompt & Model Config</h1>
      <p className="mt-1 text-ink-soft">{aiConfigured() ? "AI_API_KEY set hai — asli AI chalega." : "AI_API_KEY set nahi hai — labelled fallback chal raha hai. Key server par env me dalne se asli AI chalu hoga."}</p>
      <div className="mt-4 space-y-3">
        {sp.saved && <Notice>Naya config version save ho gaya (audit me record hai).</Notice>}
        {sp.rolled && <Notice>Purana version wapas chalu ho gaya (audit me record hai).</Notice>}
      </div>
      <form action={savePromptConfigAction} className="receipt mt-5 space-y-4 rounded-xl p-5">
        <label className="block text-sm font-black">System prompt
          <textarea name="systemPrompt" rows={5} defaultValue={active?.systemPrompt} className={`${inputCls} mt-1 font-normal`} /></label>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="block text-sm font-black">Model<input name="model" defaultValue={active?.model} className={`${inputCls} mt-1 font-normal`} /></label>
          <label className="block text-sm font-black">Temperature<input name="temperature" type="number" step="0.1" min="0" max="2" defaultValue={active?.temperature} className={`${inputCls} mt-1 font-normal`} /></label>
          <label className="block text-sm font-black">Roz ki seema — per user<input name="dailyUserCap" type="number" min="1" defaultValue={active?.dailyUserCap} className={`${inputCls} mt-1 font-normal`} /></label>
          <label className="block text-sm font-black">Roz ki seema — per workspace<input name="dailyWorkspaceCap" type="number" min="1" defaultValue={active?.dailyWorkspaceCap} className={`${inputCls} mt-1 font-normal`} /></label>
          <label className="block text-sm font-black">Max tokens<input name="maxTokens" type="number" min="100" max="4000" defaultValue={active?.maxTokens} className={`${inputCls} mt-1 font-normal`} /></label>
        </div>
        <button className={btnCls}>Naya version save karo</button>
      </form>
      <h2 className="mt-8 font-display text-xl font-black">Versions</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {configs.map((c) => (
          <li key={c.id} className="receipt flex flex-wrap items-center gap-3 rounded-xl p-3">
            <span className="font-black">v{c.version}{c.active ? " (chalu hai)" : ""}</span>
            <span className="text-ink-soft">{c.model} · caps {c.dailyUserCap}/{c.dailyWorkspaceCap} · {c.createdBy} · {c.createdAt.toLocaleString("en-IN")}</span>
            {!c.active && (
              <form action={rollbackPromptConfigAction}><input type="hidden" name="version" value={c.version} />
                <button className={btnGhost}>Ye wapas lao</button></form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

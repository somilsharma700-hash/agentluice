// Live-typing preview regression: builder fields must update the preview
// on every keystroke (input event -> local state), with no save/refresh.
import { readFileSync } from "node:fs";
const tools = readFileSync("src/app/dashboard/builder/[siteId]/builder-tools.tsx", "utf8");
const page = readFileSync("src/app/dashboard/builder/[siteId]/page.tsx", "utf8");
let pass = 0, fail = 0;
const check = (name, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${name}`); };
check("LiveSitePreview exported", /export function LiveSitePreview/.test(tools));
check("listens to input events", /addEventListener\("input", sync\)/.test(tools));
check("syncs headline/about/offers", ["s-head", "s-about", "s-offers"].every((id) => tools.includes(`text("${id}")`)));
check("syncs business basics", ["d-name", "d-cat", "d-city", "d-phone", "d-wa", "d-services"].every((id) => tools.includes(`text("${id}")`)));
check("syncs section blocks", tools.includes('textarea[name^="block__"]'));
check("autosave does not refresh mid-typing", !/if \(res\?\.ok\) router\.refresh\(\)/.test(tools));
check("builder page uses LiveSitePreview", page.includes("<LiveSitePreview"));
check("copy promises instant update", page.includes("updates as you type"));
check("preview remounts on server change (no stale snapshot)", page.includes("site!.updatedAt.toISOString()"));
check("autosave saves are serialized (no false two-tab conflict)", tools.includes("inFlight") && tools.includes("queued"));
check("autosave flushes before publish/other forms", tools.includes('document.addEventListener("submit", onSubmit, true)') && tools.includes("form.requestSubmit()"));
check("publish blocked when flush conflicts", tools.includes("if (ok) form.requestSubmit()"));
const route = readFileSync("src/app/api/builder/autosave/route.ts", "utf8");
check("preview-only save keeps updatedAt", route.includes("textChanged ? savedAtDate : site.updatedAt"));
check("no-change autosave writes nothing", route.includes("serialized === site.content && previewMode === site.previewMode"));
const actions = readFileSync("src/lib/pdf-actions.ts", "utf8");
check("unpicked suggestion empty block removed", actions.includes("keptBlocks"));
const seed = readFileSync("prisma/seed.ts", "utf8");
// Default seed update must not overwrite admin-edited description/tier/
// price; only the explicit SEED_RESTORE_CATALOG=1 branch may.
const defaultBranch = seed.match(/update: restoreCatalog[\s\S]*?: \{([\s\S]*?)\},\n\s+create: \{ \.\.\.rest/)?.[1] ?? "";
check("seed preserves admin description", seed.includes('SEED_RESTORE_CATALOG === "1"') && defaultBranch.length > 0 && !/description|tier|pricePaise/.test(defaultBranch));
console.log(`\nlive-preview: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);

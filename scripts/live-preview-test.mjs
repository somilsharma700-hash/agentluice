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
check("copy promises instant update", page.includes("preview updates instantly"));
check("preview remounts on server change (no stale snapshot)", page.includes("site!.updatedAt.toISOString()"));
const seed = readFileSync("prisma/seed.ts", "utf8");
check("seed preserves admin description", !/update: \{[\s\S]*?description: t\.description/.test(seed));
console.log(`\nlive-preview: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);

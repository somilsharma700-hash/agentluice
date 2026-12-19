// Guard: no muddy brown palettes; demo site renders real sample photos.
import { readFileSync } from "node:fs";
const read = (f) => readFileSync(f, "utf8");
let pass = 0, fail = 0;
const check = (name, ok) => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"} ${name}`); };
const catalog = read("src/lib/catalog.ts"), demo = read("src/app/site/demo/page.tsx"), preview = read("src/components/site-preview.tsx");
for (const muddy of ["#7a4a2b", "#8f3b2c", "#9a5b00"]) {
  check(`catalog free of ${muddy}`, !catalog.includes(muddy));
  check(`demo page free of ${muddy}`, !demo.includes(muddy));
  check(`legacy remap covers ${muddy}`, preview.includes(`"${muddy}"`));
}
check("salon palette deep green", catalog.includes('"#17493a"') && demo.includes('"#17493a"'));
check("demo photos unique (no repeat tiles)", (demo.match(/\/samples\/salon\.webp/g) ?? []).length === 1);
check("demo-labelled site gets sample photos", preview.includes("demo || Boolean(content.demoLabel)"));
check("real published site: no stock (samplePhotos gated)", !preview.includes("photo={published}"));
console.log(`\n${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);

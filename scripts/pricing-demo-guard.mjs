import { readFileSync } from "node:fs";
let pass=0, fail=0;
const t=(n,c)=>{ c?pass++:fail++; console.log(`${c?"PASS":"FAIL"} ${n}`); };
const catalog=readFileSync("src/lib/catalog.ts","utf8");
const seed=readFileSync("prisma/seed.ts","utf8");
const demo=readFileSync("src/app/site/demo/page.tsx","utf8");
const home=readFileSync("src/app/page.tsx","utf8");
const plans=readFileSync("src/app/plans/plans-client.tsx","utf8");
const templates=readFileSync("src/app/templates/page.tsx","utf8");
const mistakes=readFileSync("docs/mistakes-log.md","utf8");
for (const [slug,paise] of [["website",99900],["whatsapp",149900],["social",499900],["ads",599900],["geo",149900]])
  t(`plan ${slug} exact ${paise}`, new RegExp(`slug: "${slug}"[\\s\\S]{0,300}monthlyPaise: ${paise}`).test(catalog));
for (const [slug,name,paise] of [["salon-signature","Salon Signature",399900],["boutique-rail","Boutique Rail",499900]])
  t(`template ${slug} exact`, catalog.includes(`slug: "${slug}", name: "${name}"`) && catalog.includes(`pricePaise: ${paise}`));
t("seed restores approved plans", seed.includes("update: { ...rest, monthlyPaise, yearlyPaise: monthlyPaise * 10 }"));
t("seed restores template price/tier", seed.includes("tier: t.tier, pricePaise: t.pricePaise"));
for (const bad of ["7-day free trial","Growth ₹2,999","setup ₹4,999","9999999999","09999999999","98290 44556"])
  t(`banned copy absent: ${bad}`, ![catalog,home,plans,templates,demo].join("\n").includes(bad));
t("demo no phone/whatsapp number", demo.includes('phone=""') && demo.includes('whatsapp=""'));
t("demo enquiry wired", demo.includes("demoEnquiryAction") && demo.includes("enquiryDemo"));
t("mistakes log in repo", mistakes.includes("Unauthorized pricing") && mistakes.includes("menu drawer off-screen"));
console.log(`pricing-demo-guard: ${pass}/${pass+fail}`);
process.exit(fail?1:0);

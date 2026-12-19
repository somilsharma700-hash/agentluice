import {readFileSync} from "node:fs";let p=0,f=0;const t=(n,c)=>{c?p++:f++;console.log(`${c?"PASS":"FAIL"} ${n}`)};
const crm=readFileSync("src/app/admin/crm/page.tsx","utf8"),ov=readFileSync("src/app/admin/page.tsx","utf8"),schema=readFileSync("prisma/schema.prisma","utf8"),mig=readFileSync("prisma-postgres/migrations/20261220010000_lead_pipeline/migration.sql","utf8");
for(const x of ["QUALIFIED","PROPOSAL","followUpAt","Source:"])t(`crm ${x}`,crm.includes(x));
for(const x of ["Follow-ups due","Failed jobs","Super Admin · Agency OS"])t(`overview ${x}`,ov.includes(x));
t("schema source+followUp",schema.includes('source String @default("Website")')&&schema.includes("followUpAt DateTime?"));
t("migration",mig.includes("followUpAt"));
console.log(`super-admin-guard: ${p}/${p+f}`);process.exit(f?1:0);

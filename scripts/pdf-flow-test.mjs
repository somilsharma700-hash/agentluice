// Louis Agent PDF Phase 1 journey test. BASE_URL=http://localhost:3100
import { readFileSync } from "node:fs";
const BASE=(process.env.BASE_URL||"http://localhost:3100").replace(/\/+$/,"");
let p=0,f=0; const ok=(n,c,e="")=>{c?(p++,console.log("PASS",n)):(f++,console.log("FAIL",n,e));};
const jar=()=>({cookie:""});
async function req(j,path,opts={}){const r=await fetch(BASE+path,{redirect:"manual",...opts,headers:{...(j?.cookie?{cookie:j.cookie}:{}),...(opts.headers||{})}});
 const set=r.headers.getSetCookie?.()??[]; if(j&&set.length){const m=new Map(j.cookie.split("; ").filter(Boolean).map(c=>[c.split("=")[0],c]));for(const c of set){const pair=c.split(";")[0];m.set(pair.split("=")[0],pair);}j.cookie=[...m.values()].join("; ");} return r;}
const ids=h=>[...new Set([...h.matchAll(/\$ACTION_ID_([a-f0-9]+)/g)].map(m=>m[1]))];
async function act(j,path,id,fields){const fd=new FormData();fd.set(`$ACTION_ID_${id}`,"");for(const[k,v]of Object.entries(fields)){if(Array.isArray(v))v.forEach(x=>fd.append(k,x));else fd.set(k,v);}return req(j,path,{method:"POST",body:fd});}
const loc=r=>r.headers.get("location")||"";
const stamp=Date.now();
function adminCreds(){ if(process.env.FLOW_ADMIN_PASSWORD)return{email:process.env.FLOW_ADMIN_EMAIL||"admin@louisagent.in",password:process.env.FLOW_ADMIN_PASSWORD};
 const t=readFileSync(new URL("../../your_files/louis-agent-admin-credentials.txt",import.meta.url),"utf8");
 return{email:t.match(/Admin email:\s*(\S+)/)[1],password:t.match(/Admin password:\s*(\S+)/)[1]};}
async function main(){
 for(const[path,marker]of[["/","one dashboard"],["/plans","Monthly or yearly"],["/templates","Template library"],["/builder","Website"],["/whatsapp","WhatsApp"],["/social-media","Social"],["/ads","Ads"],["/how-it-works","How it works"],["/faq","Common questions"],["/contact","Send an inquiry"]]){
   const r=await req(null,path); ok(`page ${path}`,r.status===200&&(await r.text()).includes(marker));}
 // inquiry -> lead
 let html=await(await req(null,"/contact")).text();
 let r=await act(jar(),"/contact",ids(html)[0],{name:"Flow Owner",email:`lead-${stamp}@test.in`,phone:"9999999999",business:"Flow Salon",interest:"Website",message:"Website chahiye"});
 ok("inquiry sent",loc(r).includes("sent=1"),loc(r));
 // signup client
 const A=jar(); html=await(await req(A,"/signup")).text();
 r=await act(A,"/signup",ids(html)[0],{name:"Flow Owner",email:`client-${stamp}@test.in`,password:"FlowTest@123"});
 ok("signup -> dashboard",loc(r).includes("/dashboard"),loc(r));
 html=await(await req(A,"/dashboard")).text();
 ok("sidebar Active/Upgrade states",html.includes("Website Builder")&&html.includes("Upgrade")&&html.includes("Inactive"));
 // checkout website plan (test mode)
 html=await(await req(A,"/checkout?plan=website&billing=MONTHLY")).text();
 ok("checkout test-mode labelled",html.includes("Test mode")&&html.includes("₹999"));
 r=await act(A,"/checkout?plan=website&billing=MONTHLY",ids(html).at(-1),{plan:"website",billing:"MONTHLY"});
 ok("order -> dashboard Active notice",decodeURIComponent(loc(r)).includes("Active"),loc(r));
 html=await(await req(A,"/dashboard")).text();
 ok("website Active in dashboard",html.includes("Active")&&html.includes("Website Builder"));
 html=await(await req(A,"/dashboard/orders")).text();
 ok("invoice in orders",html.includes("LA-TEST-")&&html.includes("test mode"));
 // domain subdomain + own + buy test
 html=await(await req(A,"/dashboard/domain")).text();
 ok("domain 3 options + providers",html.includes("subdomain")&&html.includes("Buy a domain")&&html.includes("Own domain")&&html.includes("Namecheap")&&html.includes("Cloudflare"));
 const sub=`flow-salon-${stamp%100000}`;
 r=await act(A,"/dashboard/domain",ids(html)[1],{kind:"SUBDOMAIN",subdomain:sub});
 ok("subdomain ready",decodeURIComponent(loc(r)).includes("ready"),loc(r));
 html=await(await req(A,"/dashboard/domain")).text();
 // actions order: subdomain, buy, own, (check buttons may precede) - find by posting own with last id
 r=await act(A,"/dashboard/domain",ids(html).at(-1),{kind:"OWN",domain:`flow-${stamp%100000}.com`,provider:"Cloudflare"});
 ok("own domain pending",decodeURIComponent(loc(r)).includes("Cloudflare"),loc(r));
 // builder: paid template preview -> create -> suggestions -> publish blocked -> buy -> publish
 html=await(await req(A,"/dashboard/builder?template=salon-signature")).text();
 ok("builder templates basic+paid",html.includes("Salon Classic")&&html.includes("Salon Signature")&&html.includes("Paid"));
 const formIds=ids(html);
 r=await act(A,"/dashboard/builder?template=salon-signature",formIds.at(-1),{template:"salon-signature",name:"Flow Salon",category:"Salon & Spa",city:"Jaipur",phone:"9999999999",whatsapp:"9999999999",services:"Haircut\nFacial"});
 const sitePath=loc(r).split("?")[0];
 ok("site draft created",/\/dashboard\/builder\/.+/.test(sitePath),loc(r));
 html=await(await req(A,sitePath)).text();
 ok("fixed suggestions with changes",html.includes("Fixed prompt suggestions")&&html.includes("Make it sound premium")&&html.includes("stays unchanged")||html.includes("stay unchanged"));
 let aIds=ids(html);
 r=await act(A,sitePath,aIds[1],{siteId:sitePath.split("/").pop(),suggestion:["premium-tone","whatsapp-cta","faq"]});
 ok("suggestions applied",decodeURIComponent(loc(r)).includes("Suggestions applied"),loc(r));
 html=await(await req(A,sitePath)).text();
 ok("preview shows business + faq",html.includes("Flow Salon")&&html.includes("Common questions"));
 aIds=ids(html);
 // publish is last action; paid gate should block
 r=await act(A,sitePath,aIds.at(-1),{siteId:sitePath.split("/").pop()});
 ok("paid template publish gate",decodeURIComponent(loc(r)).includes("paid template"),loc(r));
 html=await(await req(A,sitePath)).text(); aIds=ids(html);
 // buy template action is second-last (before publish)
 r=await act(A,sitePath,aIds.at(-2),{template:"salon-signature",back:sitePath});
 ok("paid template bought test-mode",decodeURIComponent(loc(r)).includes("unlocked"),loc(r));
 html=await(await req(A,sitePath)).text(); aIds=ids(html);
 r=await act(A,sitePath,aIds.at(-1),{siteId:sitePath.split("/").pop()});
 ok("publish after purchase",decodeURIComponent(loc(r)).includes("Published"),loc(r));
 html=await(await req(A,sitePath)).text();
 const live=html.match(/\/site\/([a-z0-9-]+)/)?.[1];
 ok("live subdomain link present",!!live,live||"none");
 if(live){const pub=await req(null,`/site/${live}`);const pt=await pub.text();ok("published site public",pub.status===200&&pt.includes("Flow Salon"));}
 // isolation: other user cannot open site
 const B=jar(); html=await(await req(B,"/signup")).text();
 await act(B,"/signup",ids(html)[0],{name:"Other",email:`other-${stamp}@test.in`,password:"FlowTest@123"});
 const other=await req(B,sitePath);
 ok("other user blocked from site",other.status===404||loc(other).includes("/dashboard"),String(other.status));
 // admin sees lead/order/invoice/catalog
 const adm=jar(); const creds=adminCreds();
 html=await(await req(adm,"/login")).text();
 r=await act(adm,"/login",ids(html)[0],{email:creds.email,password:creds.password});
 ok("admin login",loc(r).includes("/admin"),loc(r));
 html=await(await req(adm,"/admin/crm")).text();
 ok("admin CRM lead+order+invoice+client",html.includes("Flow Salon")&&html.includes("Website plan")&&html.includes("LA-TEST-")&&html.includes("Clients"));
 html=await(await req(adm,"/admin/catalog")).text();
 ok("admin catalog plans+templates editable",html.includes("editable seed assumptions")&&html.includes("Salon Signature"));
 console.log(`${p} passed, ${f} failed`); process.exit(f?1:0);
}
main().catch(e=>{console.error(e);process.exit(1);});

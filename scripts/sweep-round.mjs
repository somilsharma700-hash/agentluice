import { chromium } from "playwright";
const routes=["/","/plans","/templates","/builder","/whatsapp","/social-media","/ads","/geo","/how-it-works","/faq","/contact","/trust","/login","/signup","/site/demo"];
const b=await chromium.launch();
for(const w of [390,1440]){const p=await b.newPage({viewport:{width:w,height:w===390?844:1000}});
for(const r of routes){await p.goto("http://localhost:3219"+r,{waitUntil:"networkidle"}).catch(()=>{});
const m=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,h:document.documentElement.scrollHeight,footer:document.querySelector("footer")?.getBoundingClientRect().height||0,imgs:[...document.images].filter(i=>!i.complete||i.naturalWidth===0).length}));
console.log(w,r,JSON.stringify(m));
if(["/","/plans","/templates","/site/demo"].includes(r))await p.screenshot({path:`docs/screenshots/sweep-round/${w}${r.replaceAll("/","-")||"-home"}.png`});
}}
await b.close();

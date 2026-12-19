import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
const ROOT = process.env.HOME + "/workspace/agentluice-phase1";
const BASE = process.env.BASE_URL || "http://127.0.0.1:3105";
const WIDTHS = [320,360,390,430,768,1024,1280,1440];
const ROUTES = ["/","/plans","/templates","/templates/salon-classic","/builder","/whatsapp","/social-media","/ads","/geo","/how-it-works","/faq","/contact","/trust","/login","/signup"];
async function reachable(u){try{const r=await fetch(u,{signal:AbortSignal.timeout(2000)});return r.status>0}catch{return false}}
let server=null;
if(!(await reachable(BASE))){
  server=spawn("npx",["next","start","-p","3105"],{cwd:ROOT,stdio:"ignore"});
  for(let i=0;i<60&&!(await reachable(BASE));i++) await new Promise(r=>setTimeout(r,1000));
}
let browser;
try{ browser=await chromium.launch({args:["--no-sandbox"]}); }
catch(e){ console.log("BROWSER_FAIL",String(e).split("\n")[0]); if(server)server.kill(); process.exit(2); }
let fail=0,total=0;
for(const w of WIDTHS){
  const ctx=await browser.newContext({viewport:{width:w,height:900},isMobile:w<768,hasTouch:w<768});
  for(const route of ROUTES){
    total++;
    const page=await ctx.newPage();
    try{
      await page.goto(BASE+route,{waitUntil:"networkidle",timeout:45000});
      await page.waitForTimeout(300);
      const res=await page.evaluate(()=>{
        const offenders=[];
        for(const el of document.querySelectorAll("body *")){
          const r=el.getBoundingClientRect();
          if(r.width>0&&(r.right>window.innerWidth+1||r.left<-1)){
            // skip elements inside horizontal scroll containers
            let p=el.parentElement,scroll=false;
            while(p){const s=getComputedStyle(p);if(s.overflowX==="auto"||s.overflowX==="scroll"){scroll=true;break}p=p.parentElement}
            if(!scroll) offenders.push(`${el.tagName.toLowerCase()}.${(el.className?.toString()||"").slice(0,50)} right=${Math.round(r.right)} left=${Math.round(r.left)}`);
          }
        }
        // header checks
        const header=document.querySelector("header");
        let headerInfo="";
        if(header){
          const hr=header.getBoundingClientRect();
          headerInfo=`headerH=${Math.round(hr.height)}`;
          for(const el of header.querySelectorAll("a,button,span")){
            const r=el.getBoundingClientRect();
            if(r.height>52) headerInfo+=` TALL:${el.textContent.trim().slice(0,20)}=${Math.round(r.height)}px`;
          }
        }
        return {scrollW:document.documentElement.scrollWidth,innerW:window.innerWidth,offenders:offenders.slice(0,4),headerInfo};
      });
      const bad=res.offenders.length>0||res.scrollW>res.innerW+1||res.headerInfo.includes("TALL");
      if(bad){fail++;console.log(`FAIL ${w} ${route} scrollW=${res.scrollW} ${res.headerInfo} ${res.offenders.join(" | ")}`);}
    }catch(e){fail++;console.log(`ERR ${w} ${route} ${String(e).split("\n")[0]}`);}
    await page.close();
  }
  await ctx.close();
  console.log(`width ${w} done`);
}
// Menu-open state (user screenshot 2026-12-20: drawer clipped right).
// Responsive pass without opening the menu missed it — guard it.
for(const w of [320,360,390,430]){
  const ctx=await browser.newContext({viewport:{width:w,height:844},isMobile:true,hasTouch:true});
  for(const route of ["/","/templates/salon-classic"]){
    total++;
    const page=await ctx.newPage();
    try{
      await page.goto(BASE+route,{waitUntil:"networkidle",timeout:45000});
      await page.getByRole("button",{name:"Open menu"}).click();
      await page.waitForTimeout(300);
      const res=await page.evaluate(()=>{
        const nav=document.querySelector("#mobile-nav");
        const r=nav?.getBoundingClientRect();
        const offenders=[];
        if(nav) for(const el of nav.querySelectorAll("a,button")){
          const b=el.getBoundingClientRect();
          if(b.width>0&&(b.right>window.innerWidth+1||b.left<-1)) offenders.push(`${el.textContent.trim().slice(0,20)} right=${Math.round(b.right)}`);
        }
        return {navLeft:r?Math.round(r.left):-1,navRight:r?Math.round(r.right):-1,innerW:window.innerWidth,offenders,bodyOverflow:getComputedStyle(document.body).overflow};
      });
      const bad=!res.navRight||res.navLeft<-1||res.navRight>res.innerW+1||res.offenders.length>0;
      if(bad){fail++;console.log(`FAIL menu-open ${w} ${route} nav=${res.navLeft}..${res.navRight}/${res.innerW} ${res.offenders.join(" | ")}`);}
      else console.log(`menu-open ${w} ${route} ok nav=${res.navLeft}..${res.navRight}/${res.innerW}`);
    }catch(e){fail++;console.log(`ERR menu-open ${w} ${route} ${String(e).split("\n")[0]}`);}
    await page.close();
  }
  await ctx.close();
}
console.log(`RESULT ${total-fail}/${total} pass`);
await browser.close(); if(server)server.kill();
process.exit(fail?1:0);

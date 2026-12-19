import { chromium } from "playwright";
const b=await chromium.launch();
async function login(p,email,pass){await p.goto("http://localhost:3219/login",{waitUntil:"networkidle"});await p.fill('input[type=email]',email);await p.fill('input[type=password]',pass);await p.click('button[type=submit]');await p.waitForTimeout(2500);}
let p=await b.newPage({viewport:{width:1440,height:1000}});
await login(p,"admin@louisagent.in","LocalQaPass12345");console.log("admin",p.url());
await p.goto("http://localhost:3219/admin",{waitUntil:"networkidle"});await p.screenshot({path:"docs/screenshots/sweep-round/admin-1440.png"});
await p.setViewportSize({width:390,height:844});await p.reload({waitUntil:"networkidle"});await p.screenshot({path:"docs/screenshots/sweep-round/admin-390.png"});
let c=await b.newPage({viewport:{width:390,height:844}});
const email=`qa${Date.now()}@test.in`;
await c.goto("http://localhost:3219/signup",{waitUntil:"networkidle"});
await c.fill('input[name=name]',"Glow Studio").catch(()=>{});
await c.fill('input[type=email]',email);await c.fill('input[type=password]',"LocalQaPass12345");
await c.click('button[type=submit]');await c.waitForTimeout(3000);console.log("client",c.url());
await c.goto("http://localhost:3219/dashboard",{waitUntil:"networkidle"});await c.screenshot({path:"docs/screenshots/sweep-round/dashboard-390.png"});
await c.goto("http://localhost:3219/admin",{waitUntil:"networkidle"});console.log("client->admin",c.url());
let f=await b.newPage({viewport:{width:390,height:844}});await f.goto("http://localhost:3219/",{waitUntil:"networkidle"});
const fh=await f.evaluate(()=>document.querySelector("footer").getBoundingClientRect().height);console.log("footer390",fh);
await f.evaluate(()=>scrollTo(0,document.body.scrollHeight));await f.waitForTimeout(800);await f.screenshot({path:"docs/screenshots/sweep-round/footer-390.png"});
await b.close();

import {chromium} from 'playwright';import {mkdirSync,readdirSync,renameSync,writeFileSync} from 'node:fs';
const scene=process.argv[2];const base='https://motive-hackathon.vercel.app';
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined;
const dir=`/home/user/motive/.tmp/demo/raw-${scene}`;mkdirSync(dir,{recursive:true});
const b=await chromium.launch({proxy,executablePath:process.env.CHROMIUM});
const ctx=await b.newContext({viewport:{width:1920,height:1080},recordVideo:{dir,size:{width:1920,height:1080}}});
await ctx.addInitScript(()=>{
 const st=()=>{document.documentElement.style.zoom='1.25';
  if(!document.getElementById('cur')){const c=document.createElement('div');c.id='cur';c.style.cssText='position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border:4px solid #ff6a3d;border-radius:50%;background:rgba(255,106,61,.18);z-index:2147483647;pointer-events:none;transition:transform .05s;transform:translate(-100px,-100px);box-shadow:0 0 0 3px rgba(18,20,28,.6)';document.body.appendChild(c);
   const t=document.createElement('div');t.id='tag';t.textContent='LIVE · PRODUCTION';t.style.cssText='position:fixed;left:24px;bottom:22px;background:rgba(18,20,28,.88);color:#f6f4ef;font:700 20px "DejaVu Sans Mono",monospace;padding:10px 16px;border-radius:10px;z-index:2147483646;pointer-events:none;border-left:6px solid #ff6a3d';document.body.appendChild(t);
   addEventListener('mousemove',e=>{c.style.transform=`translate(${e.clientX}px,${e.clientY}px)`},true)}};
 document.addEventListener('DOMContentLoaded',st);});
const p=await ctx.newPage();p.setDefaultTimeout(90000);const t0=Date.now();const marks={};const mark=n=>{marks[n]=(Date.now()-t0)/1000};
const hold=ms=>p.waitForTimeout(ms);
let mx=960,my=540;
async function mv(x,y,steps=28){await p.mouse.move(x,y,{steps});mx=x;my=y}
async function click(loc,pause=500){await loc.scrollIntoViewIfNeeded();await hold(250);const bx=await loc.boundingBox();await mv(bx.x+bx.width/2,bx.y+bx.height/2);await hold(pause);await p.mouse.down();await hold(70);await p.mouse.up()}
async function type(loc,v){await click(loc,200);await loc.fill('');await loc.pressSequentially(v,{delay:45})}
async function scroll(dy,ms=1800){const n=Math.round(ms/40);for(let i=0;i<n;i++){await p.mouse.wheel(0,dy/n);await hold(40)}}
const nav=async n=>{await click(p.getByRole('navigation').getByRole('button',{name:n,exact:true}).or(p.getByRole('button',{name:n,exact:true}).first()).first(),350)};
const goto=async u=>{await p.goto(base+u);await hold(2500)};
const signer='g1ss30m4grvuhyg9jgsh7aqv2ejd3jt5s7g60rga',rcpt='g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er';
if(scene==='s3'){await goto('/');mark('home');await mv(1100,500);await hold(3000);await scroll(520,2200);await hold(1200);await scroll(-520,1200);await mv(1100,60);await hold(500);await click(p.getByRole('button',{name:'Apps',exact:true}).first());await hold(1500);mark('apps')}
if(scene==='s4'){await goto('/apps');await mv(900,600);await hold(2500);await click(p.getByRole('button',{name:'Inspect WUGNOT'}));await hold(2800);
 await click(p.getByRole('button',{name:'Discover realms'}),600);await hold(3500);
 const card=p.getByRole('button',{name:/WUGNOT wrap review.*v2/});await card.waitFor();await click(card,500);await hold(2500);
 await click(p.getByRole('button',{name:'Read realm view'}),500);await p.locator('pre.render').last().waitFor();await hold(3500)}
if(scene==='s5'){await goto('/compose');await mv(700,500);await hold(1500);
 await type(p.getByLabel('Signer address'),signer);await type(p.getByLabel(/Wrap amount/),'1000');
 await click(p.getByRole('button',{name:/Add native payment/}),400);await type(p.getByLabel('Recipient address'),rcpt);await type(p.getByLabel(/Send amount/),'1000');
 mark('click');await click(p.getByRole('button',{name:/Review outcome|Review|Check/}).first(),500);
 await p.getByRole('heading',{name:/Authorize in your own wallet/}).waitFor({timeout:60000});mark('shown');await hold(1500);
 const art=p.locator('article.empty');await art.scrollIntoViewIfNeeded();await hold(2500);await scroll(500,2500);await hold(2200);await scroll(600,2500);await hold(2500)}
if(scene==='s7'){await goto('/proof');await mv(900,500);await hold(1500);
 const L=t=>p.locator('.proof-list li').filter({has:p.locator('strong',{hasText:t})}).first();const items={nth:i=>L(i==7?'Dokimi + WUGNOT with wrong final guard':'Corrected Dokimi + WUGNOT composition')};await items.nth(7).scrollIntoViewIfNeeded();await hold(2500);
 await click(items.nth(7).locator('button'),400);mark('v1');await items.nth(7).locator('p[role=status]').filter({hasText:/✓|✗|unavailable/}).waitFor({timeout:90000});mark('v1done');await hold(3500);
 await items.nth(8).scrollIntoViewIfNeeded();await hold(1500);await click(items.nth(8).locator('button'),400);mark('v2');await items.nth(8).locator('p[role=status]').filter({hasText:/✓|✗|unavailable/}).waitFor({timeout:90000});mark('v2done');await hold(3500)}
if(scene==='s8'){await goto('/apps');await mv(900,600);await scroll(1700,2500);await hold(1500);await click(p.getByRole('button',{name:/Refresh registry/}),500);await hold(3500);await scroll(900,2200);await hold(1800);await scroll(900,2200);await hold(2500)}
const mk=marks;const v=p.video();await ctx.close();await v.saveAs(`/home/user/motive/.tmp/demo/clips/raw-${scene}.webm`);await b.close();
writeFileSync(`/home/user/motive/.tmp/demo/clips/raw-${scene}.json`,JSON.stringify(mk));console.log(scene,JSON.stringify(mk));

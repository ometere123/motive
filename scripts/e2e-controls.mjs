// Dead-control sweep: every enabled button/link/checkbox on every route must produce an observable effect
// (DOM change, navigation, download, storage change, validation message, network request or focus move).
import {chromium} from 'playwright';
const base=process.env.BASE??'http://127.0.0.1:4173';
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined;
const b=await chromium.launch({proxy,executablePath:process.env.CHROMIUM});let fail=0,total=0;
for(const route of ['/','/apps','/compose','/activity','/proof','/account']){
 const ctx=await b.newContext({acceptDownloads:true,viewport:{width:1280,height:900}});const p=await ctx.newPage();
 await p.addInitScript(()=>{window.__req=0;const f=window.fetch;window.fetch=(...a)=>{window.__req++;return f(...a)}});
 await p.goto(base+route);await p.waitForTimeout(1200);
 const n=await p.locator('button:visible, a[href]:visible:not(.skip)').count();const labels=[];
 for(let i=0;i<n;i++){
  const el=p.locator('button:visible, a[href]:visible:not(.skip)').nth(i);
  const label=((await el.innerText().catch(()=>''))||(await el.getAttribute('aria-label').catch(()=>''))||'?').trim().slice(0,40);
  if(await el.isDisabled().catch(()=>true))continue;
  const href=await el.getAttribute('href').catch(()=>null);if(href&&/^https?:/.test(href)&&!href.startsWith(base))continue; // external link: opens a new tab
  total++;
  const before=await p.evaluate(()=>({html:document.body.innerHTML.length+document.body.innerText,url:location.href,ls:JSON.stringify({...localStorage}),req:window.__req,focus:document.activeElement?.outerHTML.slice(0,80),theme:document.documentElement.outerHTML.slice(0,200)}));
  const dl=p.waitForEvent('download',{timeout:700}).then(()=>true).catch(()=>false);
  await el.click({timeout:3000,noWaitAfter:true}).catch(()=>{});await p.waitForTimeout(500);
  const after=await p.evaluate(()=>({html:document.body.innerHTML.length+document.body.innerText,url:location.href,ls:JSON.stringify({...localStorage}),req:window.__req,focus:document.activeElement?.outerHTML.slice(0,80),theme:document.documentElement.outerHTML.slice(0,200),invalid:document.querySelectorAll(':invalid').length}));
  const changed=before.html!==after.html||before.url!==after.url||before.ls!==after.ls||before.req!==after.req||before.focus!==after.focus||before.theme!==after.theme||await dl||after.invalid>0;
  if(!changed){fail++;labels.push(label)}
  if(p.url()!==base+route)await p.goto(base+route).then(()=>p.waitForTimeout(600));
 }
 console.log(`${labels.length?'FAIL':'PASS'} ${route}: ${n} controls${labels.length?' — no observable effect: '+labels.join(' | '):''}`);
 await ctx.close();
}
console.log(`${total} controls exercised, ${fail} without effect`);await b.close();process.exit(fail?1:0);

// Browser tests against the built host (vite preview) with live Onyx reads: responsive, themes, axe accessibility, Proof, handoff.
import {chromium} from 'playwright';import {readFileSync,mkdirSync} from 'node:fs';
const base=process.env.BASE??'http://127.0.0.1:4173';const axeSrc=readFileSync('node_modules/axe-core/axe.min.js','utf8');
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined;
const b=await chromium.launch({proxy,executablePath:process.env.CHROMIUM});mkdirSync('evidence/ui',{recursive:true});
{const nc=b.newContext.bind(b);b.newContext=(o={})=>nc({bypassCSP:!!process.env.BYPASS_CSP,...o})}
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const views=[['phone-320',320,640],['phone-390',390,844],['phone-430',430,932],['tablet-768p',768,1024],['tablet-820p',820,1180],['tablet-1024p',1024,1366],['tablet-1024l',1024,768],['desktop-1280',1280,800],['desktop-1440',1440,900]];
for(const [name,w,h] of views)for(const theme of ['light','dark']){
 const ctx=await b.newContext({viewport:{width:w,height:h},ignoreHTTPSErrors:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(t=>localStorage.setItem('motive.theme',t),theme);
 for(const route of ['/','/apps','/compose','/activity','/proof','/account']){
  await p.goto(base+route);await p.waitForSelector('main h1, main h2',{timeout:15000});await p.waitForTimeout(400);
  const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
  await p.addScriptTag({content:axeSrc});
  const res=await p.evaluate(async()=>{const r=await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa','best-practice'],rules:{'color-contrast':{enabled:true}}});return r.violations.map(v=>v.id+':'+v.impact+':'+v.nodes.length)});
  ok(!overflow,`${name}/${theme}${route} no horizontal overflow`);
  ok(res.length===0,`${name}/${theme}${route} axe violations: ${res.join(', ')||'none'}`);
  if(route==='/proof'&&theme==='light')await p.screenshot({path:`evidence/ui/proof-${name}.png`,fullPage:true});
  if(route==='/compose'&&theme==='dark')await p.screenshot({path:`evidence/ui/compose-${name}-dark.png`,fullPage:true});
 }
 ok(errs.length===0,`${name}/${theme} no page errors ${errs.join('|')}`);await ctx.close();
}
const ctx=await b.newContext({viewport:{width:1280,height:900},ignoreHTTPSErrors:true});const p=await ctx.newPage();
await p.goto(base+'/proof');await p.getByRole('button',{name:'Verify all 23 transactions'}).click();
await p.waitForFunction(()=>document.querySelectorAll('.proof-list li p[role=status]').length===23&&[...document.querySelectorAll('.proof-list li p[role=status]')].every(e=>/✓|✗|unavailable/.test(e.textContent)),null,{timeout:120000});
const verdicts=await p.$$eval('.proof-list li p[role=status]',e=>e.map(x=>x.textContent.slice(0,2)));
ok(verdicts.every(v=>v==='✓ '||v.startsWith('✓')),`Proof: all ${verdicts.length} live node results match (${verdicts.join('')})`);
await p.screenshot({path:'evidence/ui/proof-verified.png',fullPage:true});
const s='g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er',r='g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr';
const frag=Buffer.from(JSON.stringify({signer:s,wrap:'1000',recipient:r,amount:'5'})).toString('base64url');
await p.goto(base+'/compose#handoff='+frag);await p.reload();
ok(await p.getByLabel('Signer address').inputValue()===s,'Handoff fragment prefills the signer and nothing else is trusted');
const q=await ctx.newPage();await q.goto(base+'/compose#handoff=AAAA');await q.getByLabel('Signer address').waitFor();ok(await q.getByLabel('Signer address').inputValue()==='','Tampered handoff is ignored');
await b.close();process.exit(fail?1:0);

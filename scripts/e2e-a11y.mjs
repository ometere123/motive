// Keyboard navigation, visible focus, reduced motion and 400% zoom-equivalent reflow checks.
import {chromium} from 'playwright';import {readFileSync} from 'node:fs';
const base=process.env.BASE??'http://127.0.0.1:4173';const axeSrc=readFileSync('node_modules/axe-core/axe.min.js','utf8');
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined;
const b=await chromium.launch({proxy,executablePath:process.env.CHROMIUM});let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
// Production runs: axe-core is injected by this harness as an inline script, which the production CSP (correctly) forbids; BYPASS_CSP=1 applies only to this test context.
{const nc=b.newContext.bind(b);b.newContext=(o={})=>nc({bypassCSP:!!process.env.BYPASS_CSP,...o})}
// 1. Keyboard-only traversal of every route: every focusable control shows a visible focus indicator and focus never gets trapped.
{const p=await (await b.newContext()).newPage();
 for(const r of ['/','/apps','/compose','/activity','/proof','/account']){
  await p.goto(base+r);await p.waitForTimeout(800);const seen=new Set();let noIndicator=0;
  for(let i=0;i<60;i++){await p.keyboard.press('Tab');
   const s=await p.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body)return null;const cs=getComputedStyle(e);const ring=(cs.outlineStyle!=='none'&&parseFloat(cs.outlineWidth)>0)||cs.boxShadow!=='none';return {id:(e.tagName+':'+(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,30)),ring}});
   if(s){seen.add(s.id);if(!s.ring)noIndicator++}}
  ok(seen.size>=4,`${r}: keyboard reaches ${seen.size} distinct controls`);ok(noIndicator===0,`${r}: every focused control has a visible indicator (${noIndicator} without)`);
 }
 // Keyboard activation of navigation
 await p.goto(base+'/');await p.keyboard.press('Tab');
 await p.getByRole('button',{name:/Proof/}).first().focus();await p.keyboard.press('Enter');await p.waitForTimeout(800);
 ok(await p.getByRole('heading',{name:/Check it yourself/}).count()>0,'Enter on a focused nav button opens the Proof screen');
}
// 2. Reduced motion: no animation or transition longer than 10ms remains.
{const ctx=await b.newContext({reducedMotion:'reduce'});const p=await ctx.newPage();let bad=0;
 for(const r of ['/','/apps','/compose','/proof']){await p.goto(base+r);await p.waitForTimeout(600);
  bad+=await p.evaluate(()=>[...document.querySelectorAll('*')].filter(e=>{const c=getComputedStyle(e);const d=x=>Math.max(...x.split(',').map(v=>parseFloat(v)*(v.includes('ms')?1:1000)||0));return (c.animationName!=='none'&&d(c.animationDuration)>10)||d(c.transitionDuration)>10}).length)}
 ok(bad===0,`Reduced motion removes animations and transitions (${bad} offenders)`);}
// 3. 400% zoom equivalent (1280px at 400% = 320 CSS px wide): no horizontal scroll, axe clean.
{for(const [w,h] of [[320,256],[640,512]]){const p=await (await b.newContext({viewport:{width:w,height:h}})).newPage();
 for(const r of ['/','/apps','/compose','/proof']){await p.goto(base+r);await p.waitForTimeout(600);
  const o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);ok(o<=1,`${r} @${w}px reflows without horizontal scrolling (overflow ${o}px)`);}
 await p.addScriptTag({content:axeSrc});const v=await p.evaluate(async()=>(await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa']})).violations.map(x=>x.id));ok(v.length===0,`axe @${w}px zoom: ${v.join(',')||'no violations'}`);}}
// 4. Text resize: browser minimum font size 200% via root font-size.
{const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();await p.goto(base+'/compose');await p.addStyleTag({content:'html{font-size:200% !important}'});await p.waitForTimeout(400);
 const o=await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);ok(o<=1,`200% text size: no horizontal overflow (${o}px)`);}
await b.close();console.log(fail?`${fail} FAILED`:'ALL PASS');process.exit(fail?1:0);

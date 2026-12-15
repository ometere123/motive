// Phase 2 responsive sweep: 9 widths x light/dark (via the real theme button) x routes. Overflow, touch targets, long strings, reduced motion.
import {chromium} from 'playwright';
const base=process.env.BASE??'http://127.0.0.1:4173';
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined;
const b=await chromium.launch({proxy,executablePath:process.env.CHROMIUM});let fail=0;const bad=[];
const widths=[320,390,430,768,820,1024,1280,1440,1920],routes=['/','/apps','/compose','/proof','/account','/activity'];
const LONG='gno.land/r/g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er/motive/dokimioutcomes/very/long/path/that/keeps/going/v1';
for(const theme of ['light','dark'])for(const w of widths){
  const ctx=await b.newContext({viewport:{width:w,height:900},reducedMotion:'reduce'});const p=await ctx.newPage();
  await p.goto(base+'/');await p.waitForTimeout(600);
  const tb=p.getByRole('button',{name:/theme|dark|light|☾|☀/i}).first();
  const cur=()=>p.evaluate(()=>document.documentElement.dataset.theme||'light');
  if(theme==='dark'&&await cur()!=='dark')await tb.click();
  if(theme==='dark'&&await cur()!=='dark'){bad.push(`${w}/${theme}: theme control did not switch`);}
  for(const r of routes){
    await p.goto(base+r);await p.waitForTimeout(700);
    if(theme==='dark'&&await cur()!=='dark'){await tb.click().catch(()=>{})}
    if(r==='/apps'){await p.getByLabel('Realm path').fill(LONG).catch(()=>{})}
    if(r==='/proof'){await p.getByLabel('Transaction hash').first().fill('x'.repeat(200)).catch(()=>{})}
    const m=await p.evaluate(()=>{
      const over=document.documentElement.scrollWidth>document.documentElement.clientWidth+1;
      const small=[...document.querySelectorAll('button,a[href],select,input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]),textarea')].filter(e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&!e.closest('[hidden]')&&(r.height<43.5||(r.width<43.5&&!(e.tagName==='A'&&e.closest('p,li,small,span:not(.badge)'))))}).map(e=>(e.getAttribute('aria-label')||e.textContent||e.tagName).trim().slice(0,30)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height));
      return {over,small:[...new Set(small)].slice(0,6),count:small.length}});
    if(m.over)bad.push(`${w}/${theme}${r}: horizontal overflow`);
    if(m.count)bad.push(`${w}/${theme}${r}: ${m.count} small targets e.g. ${m.small.join('; ')}`);
  }
  await ctx.close();
}
console.log(bad.length?bad.join('\n'):'no issues');console.log(`${widths.length*2*routes.length} page states checked`);await b.close();process.exit(bad.length?1:0);

// PWA: service worker installs, shell loads offline, saved draft survives offline reload, offline notice present.
import {chromium} from 'playwright';
const base=process.env.BASE??'http://127.0.0.1:4173';
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined;
const b=await chromium.launch({proxy,executablePath:process.env.CHROMIUM});const ctx=await b.newContext({serviceWorkers:'allow'});const p=await ctx.newPage();
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
await p.goto(base+'/compose');await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(1500);
const man=await p.evaluate(async()=>(await fetch('/manifest.webmanifest')).json());ok(man.display==='standalone'&&man.start_url==='/','manifest installable fields');
await p.getByLabel('Signer address').fill('g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er');await p.getByLabel(/Wrap amount/).fill('2500');
await p.getByRole('button',{name:'Save draft'}).click();
await ctx.setOffline(true);await p.reload();await p.getByLabel('Signer address').waitFor({timeout:15000});
ok(await p.getByLabel('Signer address').inputValue()==='g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er'&&await p.getByLabel(/Wrap amount/).inputValue()==='2500','Offline reload shows the shell and recovers the saved draft');
await p.getByRole('button',{name:'Review outcome'}).click();await p.waitForTimeout(1500);
ok(!(await p.locator('text=Exact unsigned transaction').count()),'Offline: no review/transaction can be prepared');
ok(await p.locator('[role=status]').filter({hasText:/.+/}).count()>0,'Offline: user sees an explanatory message, not a silent failure');
await b.close();process.exit(fail?1:0);

// Guest flow without any wallet: home -> discover -> unfamiliar realm -> receipt lookup; address-only context; network-change reset (U01, U02, D05).
import {chromium} from 'playwright';
const base=process.env.BASE??'http://127.0.0.1:4173';
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined;
const b=await chromium.launch({proxy,executablePath:process.env.CHROMIUM});let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const ctx=await b.newContext();const p=await ctx.newPage();
await p.addInitScript(()=>{delete window.adena});
await p.goto(base+'/');ok(await p.getByRole('heading',{level:1}).count()>0,'Home loads without a wallet');
await p.goto(base+'/apps');await p.getByRole('button',{name:'Discover realms'}).click();
await p.waitForFunction(()=>/packages grouped into/.test(document.body.innerText),null,{timeout:60000});ok(true,'Discovery lists live packages for a guest');
// D05: an unfamiliar realm (not published by MOTIVE) through the same pipeline
const foreign='gno.land/r/gnoland/blog';
await p.getByLabel('Realm path').fill(foreign);await p.getByRole('button',{name:'Inspect realm'}).click();
await p.getByText('LIVE REALM · onyx-1').waitFor({timeout:30000});
ok(await p.getByText(foreign).count()>0&&await p.getByText(/Untrusted network content/).count()>0,'Unfamiliar realm renders as untrusted content with original link (D05)');
ok(await p.getByText(/Interface discovery does not enable or verify writes/).count()>0,'Unfamiliar realm writes are not enabled by discovery (D05)');
// U01: receipt page for a guest
await p.goto(base+'/proof');ok(await p.getByRole('form',{name:'Reconcile a transaction'}).count()>0,'Guest can open the receipt reconciliation form');
await p.getByLabel('Transaction hash').fill('1'.repeat(64));await p.getByRole('button',{name:'Reconcile'}).click();await p.waitForTimeout(6000);
{const t=await p.locator('main').innerText();ok(/Transaction not found by this node/.test(t)&&!/Confirmed on chain|Matches the reviewed plan/i.test(t),'Unknown hash is reported as not found, never as confirmed (E23)')}
// U02: address-only context
await p.goto(base+'/account');await p.getByLabel(/address/i).first().fill('g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er');await p.getByRole('button',{name:/view|look/i}).first().click();await p.waitForTimeout(5000);
ok(await p.getByText(/public address|cannot sign|view only|no wallet/i).count()>0,'Address-only view is labelled and cannot sign');
// network change resets state
await p.goto(base+'/apps');await p.getByLabel('Realm path').fill('gno.land/r/gnoland/blog');await p.getByRole('button',{name:'Inspect realm'}).click();await p.waitForTimeout(3000);
await p.getByLabel('Network').selectOption('gnoland-1');await p.waitForTimeout(500);
ok(await p.getByText('LIVE REALM · onyx-1').count()===0&&await p.getByText(/packages grouped into/).count()===0,'Switching network clears realm detail and discovery results (U02)');
ok(await p.getByText(/Mainnet|mainnet/).count()>0,'Mainnet context is labelled');
await b.close();process.exit(fail?1:0);

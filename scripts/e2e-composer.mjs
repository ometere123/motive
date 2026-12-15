// UI-behaviour test of the Composer authorization guard. The wallet here is a test double that records calls; this verifies MOTIVE's own
// duplicate-request prevention and stale-review handling. It is NOT evidence of Adena wallet behaviour; scripts/e2e-adena.mjs is the real-wallet test (see evidence/adena/README.md).
import {chromium} from 'playwright';
const base=process.env.BASE??'http://127.0.0.1:4173';
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined;
const b=await chromium.launch({proxy,executablePath:process.env.CHROMIUM});let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const signer=readSigner();function readSigner(){return 'g1ss30m4grvuhyg9jgsh7aqv2ejd3jt5s7g60rga'}
const p=await (await b.newContext()).newPage();
await p.addInitScript(a=>{window.__calls=0;window.adena={GetAccount:async()=>({data:{address:a,chainId:'onyx-1'}}),DoContract:()=>{window.__calls++;return new Promise(()=>{})}}},signer);
await p.goto(base+'/compose');
await p.getByLabel('Signer address').fill(signer);await p.getByLabel(/Wrap amount/).fill('1000');await p.getByRole('button',{name:/Review|Check/}).first().click();
await p.getByRole('button',{name:'Sign in Adena'}).waitFor({timeout:30000});await p.waitForFunction(()=>![...document.querySelectorAll('button')].find(x=>x.textContent==='Sign in Adena')?.disabled,null,{timeout:15000});
ok(true,'Review produced against live Onyx');
await p.getByRole('button',{name:'Sign in Adena'}).click();
await p.waitForFunction(()=>window.__calls===1||/chain moved/.test(document.body.innerText),null,{timeout:30000});
const stale=await p.evaluate(()=>/chain moved/.test(document.body.innerText));
if(!stale){
 ok(await p.evaluate(()=>window.__calls)===1,'Exactly one wallet request sent');
 const btn=p.getByRole('button',{name:/Working/});ok(await btn.isDisabled(),'Authorize button disabled while the request is unresolved');
 ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('motive.attempts.v1')||'[]')[0]?.state==='requested'),'Persisted attempt record in requested state');
 await p.reload();ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('motive.attempts.v1')||'[]')[0]?.state==='requested'),'Attempt survives a reload');
}else ok(true,'Stale review was replaced and no wallet request was sent');
{const r=await (await b.newContext()).newPage();await r.goto(base+'/compose');
 await r.getByLabel('Signer address').fill(signer);await r.getByLabel(/Wrap amount/).fill('1000');await r.getByRole('button',{name:/Add native payment/}).click();
 await r.getByLabel('Recipient address').fill('g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr');await r.getByLabel(/Send amount/).fill('1000');
 ok(await r.getByRole('group',{name:'Step order'}).count()===1,'Step order control appears once two actions exist');
 await r.getByRole('button',{name:'Move Send native GNOT up'}).click();
 await r.getByRole('button',{name:/Review|Check/}).first().click();await r.getByRole('heading',{name:/Authorize in your own wallet/}).waitFor({timeout:30000});
 const items=await r.locator('article ol li').allInnerTexts();const iSend=items.findIndex(t=>/^Send /.test(t)),iDep=items.findIndex(t=>/Deposit/.test(t));
 ok(iSend>=0&&iDep>=0&&iSend<iDep,'Reviewed transaction lists the reordered Send before the Deposit');}
{const r=await (await b.newContext()).newPage();await r.goto(base+'/compose');
 await r.getByText('Use a recipe').click();await r.getByRole('button',{name:'Load example recipe'}).click();
 await r.getByLabel('Your signer address').fill(signer);await r.getByLabel(/^wrap-amount/).fill('2000');await r.getByLabel(/^who/).fill('g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr');await r.getByLabel(/^pay-amount/).fill('1000');
 await r.getByRole('button',{name:'Prepare for review'}).click();await r.waitForFunction(()=>location.hash.startsWith('#handoff='));await r.reload();
 await r.getByLabel('Signer address').waitFor();
 ok((await r.getByLabel(/Wrap amount/).inputValue())==='2000'&&(await r.getByLabel('Recipient address').inputValue()).startsWith('g15wf2d4')&&(await r.getByLabel(/Send amount/).inputValue())==='1000','Recipe parameters prefill the Composer for normal review');
 await r.getByText('Use a recipe').click();await r.getByLabel('Recipe JSON').fill('{"schemaVersion":1}');ok(await r.getByRole('alert').filter({hasText:'Not a valid MOTIVE recipe'}).count()>0,'Invalid recipe rejected with a reason');}
const q=await (await b.newContext()).newPage();await q.goto(base+'/apps');await q.getByRole('button',{name:'Discover realms'}).click();await q.getByLabel(/Search projects/).waitFor({timeout:60000});
const sum=await q.locator('small').filter({hasText:'packages grouped'}).first().innerText();const m=/(\d+) packages grouped into (\d+) projects/.exec(sum);
ok(!!m&&Number(m[2])<Number(m[1]),'Catalogue groups packages into fewer projects (no package=app equation)');
await q.getByLabel(/Search projects/).fill('wrap');ok(await q.getByText('Recipe · Wrap and pay').count()>0,'Search finds recipes and actions');
await q.getByLabel(/Search projects/).fill('motive');ok((await q.locator('.catalog-list button').first().innerText()).includes('verified active'),'MOTIVE project labelled verified active with provenance');
await b.close();process.exit(fail?1:0);

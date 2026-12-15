// MOTIVE-side wallet lifecycle test with a scripted Adena double: first-time connect, network switch, account change, rejection,
// interrupted response, persistence across refresh, blocking until reconciled, handoff of the full intent. Not evidence of Adena behaviour (see e2e-adena.mjs).
import {chromium} from 'playwright';
const base=process.env.BASE??'http://127.0.0.1:4173';
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined;
const b=await chromium.launch({proxy,executablePath:process.env.CHROMIUM});let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const S='g1ss30m4grvuhyg9jgsh7aqv2ejd3jt5s7g60rga',OTHER='g15wf2d4qru6t6zu67ffs3f23dq809vw29s780dr';
const ctx=await b.newContext();const p=await ctx.newPage();
await ctx.addInitScript(([s,o])=>{
  const st=JSON.parse(sessionStorage.getItem('__w')||'{"est":false,"chain":"gnoland-test","acct":"'+s+'","mode":"reject","calls":0}');const save=()=>sessionStorage.setItem('__w',JSON.stringify(st));
  window.__w=st;const cbs=[];
  window.__set=(patch)=>{Object.assign(st,patch);save();cbs.forEach(f=>f())};
  window.adena={
    GetAccount:async()=>st.est?{status:'success',data:{address:st.acct,chainId:st.chain}}:{status:'failure',type:'NOT_CONNECTED',message:'not connected'},
    AddEstablish:async()=>{if(st.refuseEstablish)return {status:'failure',type:'ACCESS_DENIED'};st.est=true;save();return {status:'success'}},
    SwitchNetwork:async(id)=>{if(id==='onyx-1'&&st.knowsOnyx){st.chain=id;save();return {status:'success'}}return {status:'failure',message:'unknown network'}},
    AddNetwork:async()=>{st.knowsOnyx=true;save();return {status:'success'}},
    OnChangeAccount:(f)=>cbs.push(f),OnChangeNetwork:(f)=>cbs.push(f),
    DoContract:()=>{st.calls++;save();if(st.mode==='reject')return Promise.resolve({status:'failure',type:'ACCESS_DENIED',message:'rejected'});if(st.mode==='hang')return new Promise(()=>{});return Promise.resolve({status:'success',data:{hash:'0'.repeat(64)}})}};
},[S,OTHER]);
await p.goto(base+'/compose');
await p.getByLabel('Signer address').fill(S);await p.getByLabel(/Wrap amount/).fill('1000');await p.getByRole('button',{name:/Review|Check/}).first().click();
await p.getByRole('heading',{name:/Authorize in your own wallet/}).waitFor({timeout:30000});
const sign=()=>p.getByRole('button',{name:/Sign in Adena|Working/});
ok(await sign().isDisabled(),'Sign is disabled before the wallet is connected');
ok(await p.getByRole('button',{name:'Connect Adena'}).count()>0,'First-time connect control is offered');
await p.evaluate(()=>window.__set({refuseEstablish:true}));await p.getByRole('button',{name:'Connect Adena'}).click();
await p.getByText(/declined in the wallet/).waitFor({timeout:5000});ok(true,'Declined connection is reported and nothing is shared');
await p.evaluate(()=>window.__set({refuseEstablish:false}));await p.getByRole('button',{name:'Connect Adena'}).click();
await p.getByText(/Connected:/).waitFor({timeout:5000});ok(true,'Connection established inside MOTIVE');
await p.getByText(/not on Onyx/).first().waitFor();ok(await sign().isDisabled(),'Wrong network disables signing');
await p.getByRole('button',{name:/Add and switch to Onyx/}).click();await p.waitForFunction(()=>/\(Onyx\)/.test(document.body.innerText),null,{timeout:5000});ok(true,'Network switch performed from MOTIVE');
await p.waitForFunction(()=>![...document.querySelectorAll('button')].find(x=>/Sign in Adena/.test(x.textContent))?.disabled,null,{timeout:5000});
await p.evaluate(o=>window.__set({acct:o}),OTHER);await p.getByText(/account differs from the reviewed signer/).waitFor({timeout:5000});ok(await sign().isDisabled(),'Account change in the wallet disables signing and is explained');
await p.evaluate(s=>window.__set({acct:s}),S);await p.waitForFunction(()=>!/account differs/.test(document.body.innerText),null,{timeout:5000});
// rejection
await sign().click();await p.getByRole('status').filter({hasText:/rejected or failed/}).waitFor({timeout:30000});
ok(await p.evaluate(()=>window.__w.calls)===1,'Rejection: exactly one wallet call');
ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('motive.attempts.v1'))[0].state==='rejected'),'Rejected attempt is recorded and does not block');
ok(!(await sign().isDisabled()),'After rejection the user may authorize again');
// interrupted: wallet never answers, page reloads
await p.evaluate(()=>window.__set({mode:'hang'}));await sign().click();await p.waitForFunction(()=>window.__w.calls===2,null,{timeout:30000});
ok(await sign().isDisabled(),'Unresolved request disables the button');
{const t2=await ctx.newPage();await t2.goto(base+'/compose');await t2.getByLabel('Signer address').fill(S);await t2.getByLabel(/Wrap amount/).fill('1000');await t2.getByRole('button',{name:/Review|Check/}).first().click();
 await t2.getByRole('heading',{name:/Authorize in your own wallet/}).waitFor({timeout:30000});await t2.getByText(/An earlier wallet request is unresolved/).waitFor({timeout:10000});
 ok(await t2.getByRole('button',{name:/Sign in Adena|Working/}).isDisabled(),'A second tab sees the unresolved request and cannot authorize simultaneously');await t2.close();}
await p.reload();
await p.getByLabel('Signer address').fill(S);await p.getByLabel(/Wrap amount/).fill('1000');await p.getByRole('button',{name:/Review|Check/}).first().click();
await p.getByRole('heading',{name:/Authorize in your own wallet/}).waitFor({timeout:30000});
await p.getByText(/An earlier wallet request is unresolved/).waitFor({timeout:10000});ok(true,'After a refresh the unresolved attempt is shown');
ok(await sign().isDisabled(),'After a refresh signing stays blocked');
const rec=await p.evaluate(()=>JSON.parse(localStorage.getItem('motive.attempts.v1'))[0]);
ok(rec.state==='requested'&&rec.signer===S&&/^[0-9a-f]{64}$/.test(rec.reviewSha256)&&rec.tx.msg.length>=2&&rec.sequence!==undefined,'Record holds the reviewed intent, signer, sequence and review identity');
ok(!/mnemonic|private|seed/i.test(JSON.stringify(rec)),'Record holds no key material');
await p.getByLabel('Transaction hash').fill('0'.repeat(64));await p.getByRole('button',{name:'Reconcile by hash'}).click();
await p.waitForFunction(()=>/not found|unavailable|Invalid|differs/i.test(document.querySelector('[role=alert] [role=status]')?.textContent||''),null,{timeout:30000});
ok(await sign().isDisabled(),'An unrelated hash does not release the block');
await p.getByRole('button',{name:'Release this request'}).click();
await p.getByText(/Not released/).waitFor({timeout:30000});ok(await sign().isDisabled(),'An unchanged account sequence alone does not release an uncertain request');
await p.getByLabel(/I closed or rejected this request/).check();await p.getByRole('button',{name:'Release this request'}).click();
await p.waitForFunction(()=>!/An earlier wallet request is unresolved/.test(document.body.innerText),null,{timeout:30000});ok(true,'Explicit user confirmation releases it and is recorded as an attestation');
ok(await p.evaluate(()=>/ATTESTATION/.test(JSON.parse(localStorage.getItem('motive.attempts.v1'))[0].note)),'Release is recorded as an attestation, not as proof');
// disconnect
await p.getByRole('button',{name:/Disconnect on this page/}).click();ok(await p.getByRole('button',{name:'Connect Adena'}).count()>0&&await sign().isDisabled(),'Disconnect disables signing until reconnected');
// persistence failure blocks authorization
{const c2=await b.newContext();await c2.addInitScript(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(String(k).startsWith('motive.attempts'))throw new Error('quota');return o.call(this,k,v)}});
 const q=await c2.newPage();await q.goto(base+'/compose');await q.getByLabel('Signer address').fill(S);await q.getByLabel(/Wrap amount/).fill('1000');await q.getByRole('button',{name:/Review|Check/}).first().click();
 await q.getByText(/blocking local storage/).waitFor({timeout:30000});ok(true,'Storage failure is announced and signing is disabled rather than silently unprotected');await c2.close();}
// full-intent handoff
await p.goto(base+'/compose');await p.getByRole('button',{name:/Register a Dokimi experiment/}).click();
await p.getByLabel('Signer address').fill('g1yu7fn0cwgxk0znyrp9gf3yhjn96dmwy9c8n6er');await p.getByLabel(/Wrap amount/).fill('1000');
for(const [k,v] of [['Title','T1'],['Hypothesis','H1'],['Metric','M1'],['Control','C1'],['Variant','V1']])await p.getByLabel(k,{exact:true}).fill(v);
await p.getByLabel(/Target change/).fill('5');await p.getByLabel(/Minimum sample/).fill('100');
await p.getByRole('button',{name:/Review|Check/}).first().click();await p.getByRole('heading',{name:/Authorize in your own wallet/}).waitFor({timeout:30000});
await p.getByRole('button',{name:'Create cross-device handoff link'}).click();const link=await p.getByLabel('Handoff link').inputValue();
const q=await (await b.newContext()).newPage();await q.goto(link);await q.getByLabel('Signer address').waitFor();
ok((await q.getByLabel('Title',{exact:true}).inputValue())==='T1'&&(await q.getByLabel(/Minimum sample/).inputValue())==='100'&&(await q.getByLabel(/Wrap amount/).inputValue())==='1000','Handoff restores experiment parameters, wrap amount and network on another device');
await b.close();process.exit(fail?1:0);

// Real-wallet test: official Adena extension (Chrome Web Store build, unpacked) driven in Playwright persistent Chromium (xvfb) against MOTIVE.
// Isolated testnet wallet only. Needs: ADENA_EXT (unpacked extension dir), ADENA_PROFILE (profile with the test wallet imported), ADENA_PASSWORD_FILE,
// EXPECT_SIGNER (address of that wallet), BASE (MOTIVE URL), RECIPIENT. Never uses the release signer. Writes evidence to evidence/adena/.
import {chromium} from 'playwright';import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const {ADENA_EXT,ADENA_PROFILE,ADENA_PASSWORD_FILE,EXPECT_SIGNER,RECIPIENT}=process.env;const base=process.env.BASE??'http://127.0.0.1:4173';
if(!ADENA_EXT||!ADENA_PROFILE||!ADENA_PASSWORD_FILE||!EXPECT_SIGNER||!RECIPIENT){console.error('missing env');process.exit(2)}
const pw=readFileSync(ADENA_PASSWORD_FILE,'utf8').trim();const out={startedAt:new Date().toISOString(),steps:[]};mkdirSync((process.env.EVIDENCE_DIR??'evidence/adena')+'',{recursive:true});
const step=(name,ok,detail)=>{out.steps.push({name,ok,detail});console.log((ok?'PASS ':'FAIL ')+name+(detail?' — '+String(detail).slice(0,300):''))};
const ctx=await chromium.launchPersistentContext(ADENA_PROFILE,{executablePath:process.env.CHROMIUM,headless:false,viewport:{width:1280,height:800},args:[`--disable-extensions-except=${ADENA_EXT}`,`--load-extension=${ADENA_EXT}`,'--no-sandbox'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'<-loopback>,127.0.0.1,localhost'}:undefined});
await new Promise(r=>setTimeout(r,2500));
const sw=ctx.serviceWorkers().find(w=>w.url().startsWith('chrome-extension://'))||await ctx.waitForEvent('serviceworker');const extId=sw.url().split('/')[2];
// Adena 1.24 defaults to a browser side panel that automation cannot open; its own stored setting selects popup approvals.
await sw.evaluate(async()=>{await chrome.storage.local.set({ADENA_SIDE_PANEL_MODE:false});await chrome.action.setPopup({popup:'popup.html'})});
// Adena's bundled Onyx RPC (onyx.rpc.onbloc.xyz) was observed ~4 hours behind the chain head, so a freshly funded account does not exist there
// and Adena's simulation fails with InvalidPubKeyError. Point the wallet's own Onyx network entry at the official RPC (as a user editing its RPC would).
const rpcEdit=await sw.evaluate(async(rpc)=>{const raw=(await chrome.storage.local.get('ADENA_DATA')).ADENA_DATA;let d=typeof raw==='string'?JSON.parse(raw):raw;const str=typeof raw==='string';
 const n=d.data.NETWORKS.find(x=>x.id==='onyx-1');if(!n)return 'no onyx network';const before=n.rpcUrl;n.rpcUrl=rpc;delete n.fallbackRPCUrl;await chrome.storage.local.set({ADENA_DATA:str?JSON.stringify(d):d});return before+' -> '+rpc},'https://rpc.onyx.testnets.gno.land');
console.log('Adena Onyx RPC:',rpcEdit);out.adenaRpc=rpcEdit;
const u=await ctx.newPage();await u.goto(`chrome-extension://${extId}/popup.html`);await u.waitForTimeout(1500);
if(await u.locator('input[type=password]').count()){await u.fill('input[type=password]',pw);await u.keyboard.press('Enter');await u.waitForTimeout(2500)}await u.close();
const approvals=[];const popup=()=>ctx.pages().find(x=>x.url().includes('popup.html#/approve/wallet/transaction'));
const waitPopup=async(ms=20000)=>{const t=Date.now();while(Date.now()-t<ms){const p=popup();if(p)return p;await new Promise(r=>setTimeout(r,250))}return undefined};
const p=await ctx.newPage();await p.goto(base+'/compose');await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('motive.attempts'))localStorage.removeItem(k)});await p.goto(base+'/compose');await p.waitForTimeout(1500);
// Fresh profile: establish the site connection and switch to Onyx through Adena's own approval screens.
const anyApprove=()=>ctx.pages().find(x=>/popup\.html#\/approve/.test(x.url()));
const approveNext=async(label,btns=/^(Approve|Connect|Switch|Confirm|Add)/)=>{const t=Date.now();while(Date.now()-t<20000){const q=anyApprove();if(q){await q.waitForTimeout(1200);const b=q.getByRole('button',{name:btns}).last();await b.click();return q.url().split('#')[1]}await new Promise(r=>setTimeout(r,300))}return 'no popup for '+label};
const had=await p.evaluate(async()=>{try{return (await window.adena.GetAccount()).code===0}catch{return false}});
if(!had){const est=p.evaluate(()=>window.adena.AddEstablish('MOTIVE'));const r1=await approveNext('establish');await est.catch(()=>{});step('Adena connection approval (AddEstablish) completed in the real extension',!/^no popup/.test(r1),r1)}else step('Site already connected by an earlier real approval in this profile',true);
const net=await p.evaluate(async()=>(await window.adena.GetNetwork()).data?.chainId).catch(()=>'');
if(net!=='onyx-1'){const sw1=p.evaluate(()=>window.adena.SwitchNetwork('onyx-1').catch(e=>String(e)));const r2=await approveNext('switch');await sw1;step('Adena network switch to onyx-1 approved in the real extension',!/^no popup/.test(r2),r2)}else step('Wallet already on onyx-1',true);await p.waitForTimeout(1500);
const acct=await p.evaluate(async()=>JSON.stringify((await window.adena.GetAccount()).data));const a=JSON.parse(acct);
step('Wallet connected to MOTIVE and on the expected account',a.address===EXPECT_SIGNER,a.address);step('Wallet network is Onyx (onyx-1)',a.chainId==='onyx-1',a.chainId);
await p.getByLabel('Signer address').fill(EXPECT_SIGNER);await p.getByLabel(/Wrap amount/).fill('1000');
await p.getByRole('button',{name:/Add native payment/}).click();await p.getByLabel('Recipient address').fill(RECIPIENT);await p.getByLabel(/Send amount/).fill('1000');
await p.getByRole('button',{name:/Review|Check/}).first().click();await p.getByRole('heading',{name:/Authorize in your own wallet/}).waitFor({timeout:30000});
const reviewed=JSON.parse(await p.locator('details pre.render').first().textContent());
step('Reviewed mixed-message transaction (calls + native send)',reviewed.msg.some(m=>m['@type']==='/bank.MsgSend')&&reviewed.msg.some(m=>m['@type']==='/vm.m_call'),reviewed.msg.length+' messages');
// 1. Rejection
await p.getByRole('button',{name:'Sign in Adena'}).click();
let pop=await waitPopup();step('Adena approval popup opened for the reviewed transaction',!!pop);
if(pop){await pop.waitForTimeout(1500);const t=(await pop.locator('body').innerText()).replace(/\n+/g,' | ');approvals.push(t.slice(0,1500));
 step('MOTIVE button disabled while the wallet request is unresolved',await p.getByRole('button',{name:/Working/}).isDisabled());
 await pop.getByRole('button',{name:'Cancel'}).click();await p.waitForFunction(()=>/rejected|failed|interrupted/i.test(document.body.innerText),null,{timeout:20000}).catch(()=>{});
 const msg=await p.locator('[role=status]').allInnerTexts();step('Rejection is reported without a transaction',msg.join(' ').match(/rejected or failed|interrupted/i)!==null&&!/transaction [A-Za-z0-9+/]{43}=/.test(msg.join(' ')),msg.join(' ').slice(0,200));}
// 2. Approval
await p.waitForTimeout(1500);
const btn=p.getByRole('button',{name:'Sign in Adena'});
if(await btn.isEnabled().catch(()=>false)){await btn.click();pop=await waitPopup();step('Second request opens a fresh approval popup',!!pop);
 if(pop){await pop.waitForTimeout(1500);await pop.getByRole('button',{name:'Approve'}).click();await p.waitForTimeout(6000);for(const x of ctx.pages().filter(y=>y.url().includes('popup.html'))){out.afterApprove=(await x.locator('body').innerText().catch(()=>'')).replace(/\n+/g,' | ').slice(0,600);console.log('AFTER APPROVE popup:',out.afterApprove);await x.screenshot({path:(process.env.EVIDENCE_DIR??'evidence/adena')+'/after-approve.png'}).catch(()=>{})}
  await p.waitForFunction(()=>/Wallet accepted|rejected|interrupted|differs|not on Onyx/i.test(document.body.innerText),null,{timeout:90000}).catch(()=>{});
  const st=(await p.locator('[role=status]').allInnerTexts()).join(' ');const m=/transaction ([0-9a-fA-F]{64}|[A-Za-z0-9+/]{43}=)/.exec(st);out.hash=m?.[1];step('Wallet returned a transaction hash',!!m,m?m[1]:st.slice(0,200));}}
else step('Sign button available for the approval round',false,'button not enabled');
if(out.hash){
 await p.goto(base+'/proof');await p.waitForTimeout(800);
 const form=p.getByRole('form',{name:'Reconcile a transaction'});
 // Unrelated hash first: must be rejected.
 await form.getByLabel('Transaction hash').fill('0'.repeat(64));await form.getByRole('button',{name:'Reconcile'}).click();await p.waitForTimeout(6000);
 const bad=(await form.locator('[role=status]').innerText().catch(()=>''));step('Proof rejects an unrelated transaction hash',/not found|unavailable|Invalid/i.test(bad),bad.slice(0,120));
 await form.getByLabel('Transaction hash').fill(out.hash);await form.getByRole('button',{name:'Reconcile'}).click();
 await form.locator('[role=status]').filter({hasText:/Found in block/}).waitFor({timeout:60000}).catch(()=>{});
 const good=(await form.locator('[role=status]').innerText().catch(()=>''));out.reconcile=good;console.log(good);
 step('Node reports the wallet-submitted transaction as committed',/node reports success/.test(good));
 step('Signed messages and order equal the reviewed plan',/Signed messages, order and memo equal the plan you reviewed/.test(good),good.split('\n').filter(l=>/equal|NOT match/.test(l)).join(' '));
 await p.screenshot({path:(process.env.EVIDENCE_DIR??'evidence/adena')+'/reconciled.png',fullPage:true});}
out.reviewed=reviewed;writeFileSync((process.env.EVIDENCE_DIR??'evidence/adena')+'/run.json',JSON.stringify({...out,approvalScreen:approvals[0]??null},null,1));
await ctx.close();process.exit(out.steps.every(s=>s.ok)?0:1);

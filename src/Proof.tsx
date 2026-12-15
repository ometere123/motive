import {useRef,useState} from 'react';
import {loadAttempts,observeTransaction,findTransactionHeight,dokimiCount,decodeTransaction,verifyDecodedAgainstIntent,type DecodedTx,type Network} from '@motive-gno/sdk';
import evidence from './evidence/onyx.json';
import {activeDeployment} from './deployment';
type Item=(typeof evidence)['items'][number];
type State={status:'idle'|'checking'|'match'|'mismatch'|'error';note?:string;decoded?:DecodedTx|null;intent?:string};
const describe=(m:Record<string,unknown>)=>m['@type']==='/bank.MsgSend'?`Send ${m.amount} to ${m.to_address}`:m['@type']==='/vm.m_call'?`Call ${String(m.pkg_path).split('/').slice(-2).join('/')}.${m.func}(${(m.args as string[]).map(a=>a.length>24?a.slice(0,24)+'…':a).join(', ')})${m.send?` sending ${m.send}`:''}`:String(m['@type']);
/** Public-network proof screen: every item is re-checked live against the Onyx node by block height and hash. */
export function Proof({network}:{network:Network}){
 const [state,setState]=useState<Record<string,State>>({});
 const [extra,setExtra]=useState('');
 const run=useRef(0);
 const dep=activeDeployment('onyx-1');
 if(network!=='onyx-1')return <section className="simple"><span className="eyebrow">PROOF</span><h1>Proof is recorded on Onyx.</h1><p>Switch the network to Onyx testnet. No mainnet execution has taken place.</p></section>;
 async function verify(item:Item){
  setState(s=>({...s,[item.id]:{status:'checking'}}));
  try{
   const r=await observeTransaction('onyx-1',item.height,item.hash);
   const ok=r.nodeReportedResult===item.expected;
   const intended=(item as {intended?:unknown}).intended;
   const m0=(intended as {msg?:{caller?:string;from_address?:string}[]}|undefined)?.msg?.[0];const who=m0?.caller??m0?.from_address??dep?.owner??'';
   const v=intended?verifyDecodedAgainstIntent(r.transactionBase64,intended,who,item.id==='adena-wallet-execution'?'at-most':'exact'):null;
   const decoded=v?v.decoded:(()=>{try{return decodeTransaction(r.transactionBase64)}catch{return null}})();
   const intent=v?(v.matches?'Decoded messages, order, fee and memo equal the plan MOTIVE authorized.':`Decoded transaction differs from the authorized plan: ${v.reason}`):'No message plan recorded for this item (package upload).';
   const good=ok&&(!v||v.matches);
   setState(s=>({...s,[item.id]:{status:good?'match':'mismatch',decoded,intent,note:`Node reports ${r.nodeReportedResult} at block ${r.height}, index ${r.index}.`}}));
  }catch(e){setState(s=>({...s,[item.id]:{status:'error',note:e instanceof Error?e.message:'Check failed'}}))}
 }
 async function all(){const id=++run.current;for(const it of evidence.items){if(id!==run.current)return;await verify(it)}}
 const badge=(s?:State)=>!s||s.status==='idle'?'Not yet checked':s.status==='checking'?'Checking…':s.status==='match'?'✓ Node result matches the expected verdict':s.status==='mismatch'?'✗ Node result differs from the expected verdict':'Check unavailable';
 return <section className="simple proof">
  <span className="eyebrow">PUBLIC PROOF · ONYX TESTNET</span><h1>Check it yourself.</h1>
  <p>These are real Onyx transactions from the MOTIVE deployer. Each button fetches the block from the public node and compares the node-reported result with what MOTIVE claimed. Failed attempts are deliberate: the final outcome guard rejected them and every earlier change in the same transaction was reverted. A node observation is not a light-client proof.</p>
  {dep&&<div className="empty"><strong>Deployment</strong><p className="mono">Deployer {dep.owner}</p><p className="mono">{dep.paths.guard}</p><p className="mono">{dep.paths.dokimiGuard}</p><p className="mono">{dep.paths.registry}</p><small>Source digests are checked on every transaction preparation; run <code>node scripts/verify-onyx.mjs</code> to compare them yourself.</small></div>}
  <button className="primary" onClick={()=>void all()}>Verify all {evidence.items.length} transactions</button>
  <ol className="proof-list">{evidence.items.map(it=>{const s=state[it.id];return <li key={it.id} className="empty stack">
   <strong>{it.title}</strong><span className="eyebrow">{it.expected==='failure'?'DELIBERATE FAILURE · REVERTED':'COMMITTED'} · block {it.height} · sequence {it.sequence}</span>
   <p>{it.summary}</p><p className="mono">{it.hash}</p><small>Gas used {it.gasUsed} · debited {it.spentUgnot} ugnot (fees and storage)</small>
   <button className="secondary" disabled={s?.status==='checking'} onClick={()=>void verify(it)}>Verify on Onyx</button>
   <p role="status" className={s?.status==='mismatch'||s?.status==='error'?'error':''}>{badge(s)}{s?.note?` — ${s.note}`:''}</p>
   {s?.decoded&&<details open><summary>Decoded from the on-chain bytes</summary><ol className="mono">{s.decoded.msg.map((m,i)=><li key={i}>{describe(m)}</li>)}</ol><small>Fee {s.decoded.fee.gas_fee}, gas wanted {s.decoded.fee.gas_wanted}, memo “{s.decoded.memo}”, signer key {s.decoded.signatures[0]?.pubKeyBase64.slice(0,16)}… ({s.decoded.signatures.length} signature)</small><p>{s.intent}</p></details>}</li>})}</ol>
  <Reconcile/>
  <div className="empty stack"><strong>Current-state observation (not historical evidence)</strong><p>The corrected Dokimi + WUGNOT plan registered exactly one experiment; the failed attempt left none.</p>
   <button className="secondary" onClick={async()=>{setExtra('Reading…');try{setExtra('Dokimi experiments on Onyx now: '+await dokimiCount())}catch{setExtra('Count unavailable')}}}>Read Dokimi count</button><p role="status">{extra}</p></div>
 </section>
}

/** Reconcile a transaction by hash (height optional). If the hash matches a plan this device submitted, or the user pastes a saved review, the signed messages
 *  are compared with it; otherwise only decoded contents and the node-reported result are shown. Unrelated hashes are rejected. */
function Reconcile(){
 const [height,setHeight]=useState('');const [hash,setHash]=useState('');const [review,setReview]=useState('');const [out,setOut]=useState<{ok:boolean;lines:string[]}|null>(null);const [busy,setBusy]=useState(false);
 async function go(e:React.FormEvent){e.preventDefault();setBusy(true);setOut(null);
  try{const h=hash.trim();const at=height.trim()||await findTransactionHeight('onyx-1',h);
   const r=await observeTransaction('onyx-1',at,h);const d=decodeTransaction(r.transactionBase64);
   const known=evidence.items.find(i=>i.hash===r.hashBase64);
   let plan:{msg:unknown;fee:unknown;memo:unknown}|undefined,signer='',source='';
   const hex=[...atob(r.hashBase64)].map(c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('');
   try{const subs=JSON.parse(localStorage.getItem('motive.submissions')??'[]');const m=Array.isArray(subs)?subs.find((x:{hash?:string})=>x?.hash===hex||x?.hash===r.hashBase64):undefined;if(m){plan=m.tx;signer=m.signer;source='the plan you reviewed and sent to your wallet on this device'}}catch{/* none */}
   if(!plan){try{const at=loadAttempts(localStorage).find(x=>x.hash&&(x.hash===hex||x.hash===r.hashBase64));if(at){plan={msg:at.tx.msg,fee:at.tx.fee,memo:at.tx.memo};signer=at.signer;source='the plan you reviewed and sent to your wallet on this device'}}catch{/* none */}}
   if(!plan&&review.trim()){try{const j=JSON.parse(review);const t=j.tx??j;plan={msg:t.msg,fee:t.fee,memo:t.memo};signer=j.intent?.signer??t.msg?.[0]?.caller??t.msg?.[0]?.from_address??'';source='the saved review you pasted'}catch{throw new Error('The pasted review is not valid JSON')}}
   const lines=[`Found in block ${r.height} at index ${r.index}; node reports ${r.nodeReportedResult}.`,...d.msg.map(describe),`Fee ${d.fee.gas_fee} (gas limit ${d.fee.gas_wanted}), memo “${d.memo}”.`];
   let ok=true;
   if(plan){const v=verifyDecodedAgainstIntent(r.transactionBase64,plan,signer,'at-most');ok=v.matches;lines.push(v.matches?`Signed messages, order and memo equal ${source}${v.fee==='within-reviewed-maximum'?'; the wallet set a lower fee and gas limit than reviewed':''}.`:`Does NOT match ${source}: ${v.reason}.`)}
   else lines.push(known?`This is MOTIVE evidence item “${known.title}”.`:'No reviewed plan found for this hash on this device. Only decoded contents and the node-reported result are shown; intent is unknown.');
   setOut({ok,lines})}
  catch(err){setOut({ok:false,lines:[err instanceof Error?err.message:'Check failed']})}
  setBusy(false)}
 return <form className="empty stack" onSubmit={e=>void go(e)} aria-label="Reconcile a transaction">
  <strong>Reconcile your own transaction</strong><p>Paste the transaction hash from your wallet. MOTIVE finds the block, decodes the signed messages and compares them with the plan you reviewed. A hash that is not in the block is rejected.</p>
  <label>Transaction hash<input value={hash} onChange={e=>setHash(e.target.value)} className="mono" required/></label>
  <label>Block height (optional)<input inputMode="numeric" value={height} onChange={e=>setHeight(e.target.value)}/></label>
  <label>Saved review JSON (optional, for a transaction sent from another device)<textarea rows={3} value={review} onChange={e=>setReview(e.target.value.slice(0,40000))} className="mono"/></label>
  <button className="secondary" disabled={busy}>{busy?'Checking…':'Reconcile'}</button>
  {out&&<div role="status" className={out.ok?'':'error'}>{out.lines.map((l,i)=><p key={i}>{l}</p>)}</div>}
 </form>
}

import {useRef,useState} from 'react';
import {observeTransaction,dokimiCount,type Network} from '@motive-gno/sdk';
import evidence from './evidence/onyx.json';
import {activeDeployment} from './deployment';
type Item=(typeof evidence)['items'][number];
type State={status:'idle'|'checking'|'match'|'mismatch'|'error';note?:string};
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
   setState(s=>({...s,[item.id]:{status:ok?'match':'mismatch',note:`Node reports ${r.nodeReportedResult} at block ${r.height}, index ${r.index}.`}}));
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
   <p role="status" className={s?.status==='mismatch'||s?.status==='error'?'error':''}>{badge(s)}{s?.note?` — ${s.note}`:''}</p></li>})}</ol>
  <div className="empty stack"><strong>State read-back</strong><p>The corrected Dokimi + WUGNOT plan registered exactly one experiment; the failed attempt left none.</p>
   <button className="secondary" onClick={async()=>{setExtra('Reading…');try{setExtra('Dokimi experiments on Onyx now: '+await dokimiCount())}catch{setExtra('Count unavailable')}}}>Read Dokimi count</button><p role="status">{extra}</p></div>
 </section>
}

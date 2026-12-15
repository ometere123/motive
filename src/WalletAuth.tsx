import {useEffect,useState} from 'react';
import {adena,walletState,connectAdena,switchToOnyx,watchWallet,authorizeWithAttempt,blockingAttempt,loadAttempts,storageWorks,withAuthorizationLock,reconcileAttempt,abandonAttempt,getNativeAccount,type WalletState,type ReviewedTx,type Attempt} from '@motive-gno/sdk';

const store=():{getItem(k:string):string|null;setItem(k:string,v:string):void}=>{try{localStorage.getItem('x');return localStorage}catch{return {getItem:()=>null,setItem:()=>{}}}};

/** Wallet connection state bar: first-time connect, network selection, disconnect (local), account/network change events. */
export function WalletBar({signer,onState}:{signer?:string;onState?:(s:WalletState)=>void}){
  const [s,setS]=useState<WalletState>({installed:!!adena(),connected:false,onOnyx:false});
  const [busy,setBusy]=useState(false);const [forgot,setForgot]=useState(()=>sessionStorage.getItem('motive.walletForgotten')==='1');
  const apply=(n:WalletState)=>{setS(n);onState?.(n)};
  useEffect(()=>{if(!forgot)void walletState().then(apply);watchWallet(n=>{if(sessionStorage.getItem('motive.walletForgotten')!=='1')apply(n)})},[]);// eslint-disable-line react-hooks/exhaustive-deps
  const act=async(f:()=>Promise<WalletState>)=>{setBusy(true);try{apply(await f())}finally{setBusy(false)}};
  const mismatch=s.connected&&signer&&s.address&&s.address!==signer;
  return <div className="stack wallet-bar" aria-label="Wallet connection">
    <strong>Wallet</strong>
    {!s.installed&&<p>Adena was not detected in this browser. Install Adena, or use the cross-device handoff below to authorize on another device.</p>}
    {s.installed&&(forgot||!s.connected)&&<><p>{s.message??'MOTIVE is not connected to Adena.'}</p><button className="secondary" disabled={busy} onClick={()=>{sessionStorage.removeItem('motive.walletForgotten');setForgot(false);void act(connectAdena)}}>Connect Adena</button></>}
    {s.installed&&s.connected&&!forgot&&<>
      <p>Connected: <code>{s.address}</code> · network <b>{s.chain??'unknown'}</b>{s.onOnyx?' (Onyx)':''}</p>
      {!s.onOnyx&&<><p role="alert">The wallet is not on Onyx (onyx-1). Nothing can be signed until you switch.</p><button className="secondary" disabled={busy} onClick={()=>void act(switchToOnyx)}>Add and switch to Onyx</button></>}
      {mismatch&&<p role="alert">The wallet account differs from the reviewed signer ({signer}). Switch accounts in Adena; nothing will be requested.</p>}
      <button className="text-button" onClick={()=>{sessionStorage.setItem('motive.walletForgotten','1');setForgot(true);onState?.({installed:true,connected:false,onOnyx:false})}}>Disconnect on this page</button>
      <small>Disconnect only stops this page from using the wallet; revoke site access inside Adena to remove it fully.</small></>}
  </div>;
}

/** Attempt resolution: shown whenever an earlier request for this signer is unresolved, including after a refresh. */
function Unresolved({signer,onChange}:{signer:string;onChange:()=>void}){
  const a=blockingAttempt(store(),signer);const [hash,setHash]=useState(a?.hash??'');const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);const [attest,setAttest]=useState(false);
  if(!a)return null;
  const go=async(f:()=>Promise<{ok:boolean;reason:string}>)=>{setBusy(true);try{const r=await f();setMsg(r.reason);onChange()}finally{setBusy(false)}};
  return <div role="alert" className="stack empty"><strong>An earlier wallet request is unresolved</strong>
    <p>{a.kind} · review {a.reviewSha256.slice(0,12)}… · state <b>{a.state}</b> · account sequence {a.sequence??'not recorded'}{a.hash?<> · hash <code>{a.hash}</code></>:null}. Another authorization is blocked until this is reconciled.</p>
    <label>Transaction hash<input value={hash} onChange={e=>setHash(e.target.value.trim())} placeholder="paste or confirm the hash"/></label>
    <button className="secondary" disabled={busy||!hash} onClick={()=>void go(()=>reconcileAttempt(store(),a,hash))}>Reconcile by hash</button>
    <label><input type="checkbox" checked={attest} onChange={e=>setAttest(e.target.checked)}/> I closed or rejected this request in my wallet</label>
    <button className="secondary" disabled={busy} onClick={()=>void go(()=>abandonAttempt(store(),a,{attest}))}>Release this request</button>
    <small>Release works when the plan's deadline has passed, or when you confirm above. A hash that does not match the reviewed plan never releases it.</small>
    <p role="status">{msg}</p></div>;
}
export function AttemptLog({signer}:{signer?:string}){
  const list=loadAttempts(store()).filter(a=>!signer||a.signer===signer).slice(0,5);
  if(!list.length)return null;
  return <details><summary>Wallet attempts on this device ({list.length})</summary><ul>{list.map((a:Attempt)=><li key={a.id}>{a.kind} · {a.state}{a.hash?` · ${a.hash}`:''}{a.height?` · block ${a.height}`:''}{a.note?` · ${a.note}`:''}</li>)}</ul></details>;
}

/** Shared authorize step: Composer and Publisher Studio both go through this. `before` returns an error string to stop (e.g. the review went stale). */
export function Authorize({tx,signer,sha,kind,deadline,before,onDone}:{tx:ReviewedTx;signer:string;sha:string;kind:string;deadline?:string;before?:()=>Promise<string|undefined>;onDone?:(hash?:string)=>void}){
  const [busy,setBusy]=useState(false);const [msg,setMsg]=useState('');const [w,setW]=useState<WalletState>();const [,tick]=useState(0);
  const blocked=!!blockingAttempt(store(),signer)||!storageWorks(store());
  useEffect(()=>{const f=(e:StorageEvent)=>{if(e.key?.startsWith('motive.attempts'))tick(n=>n+1)};window.addEventListener('storage',f);return()=>window.removeEventListener('storage',f)},[]);
  async function go(){
    if(busy)return;setBusy(true);setMsg('Checking before anything reaches the wallet…');
    try{
      const stale=await before?.();if(stale){setMsg(stale);return}
      let acct:{account?:string;sequence?:string}={};
      try{const a=await getNativeAccount('onyx-1',signer);if(a.exists)acct={account:a.account,sequence:a.sequence}}catch{/* sequence optional */}
      setMsg('Waiting for your wallet…');
      const lk=await withAuthorizationLock(()=>authorizeWithAttempt(store(),{tx,signer,reviewSha256:sha,kind,deadline,accountNumber:acct.account,sequence:acct.sequence}));
      if(!lk.ok){setMsg(lk.reason);return}
      const r=lk.value;
      setMsg(r.ok?`Wallet accepted the request${r.hash?` · transaction ${r.hash}`:''}. Reconciling is required before another request; acceptance is not a verified outcome.`:r.reason);
      if(r.ok){onDone?.(r.hash);if(r.hash){const at=r.attempt;if(at)await reconcileAttempt(store(),at,r.hash).then(x=>setMsg(m=>m+' '+(x.ok?x.reason:'Not yet confirmed on the node: '+x.reason)))}}
    }catch(e){setMsg(e instanceof Error?e.message:'The request failed before reaching the wallet.')}
    finally{setBusy(false);tick(n=>n+1)}
  }
  return <div className="stack"><WalletBar signer={signer} onState={setW}/>
    {!storageWorks(store())&&<p role="alert">This browser is blocking local storage, so MOTIVE cannot keep the duplicate-request protection. Signing is disabled. Allow site storage (or leave private mode) and reload.</p>}
    <Unresolved signer={signer} onChange={()=>tick(n=>n+1)}/>
    <button className="primary" disabled={busy||blocked||!w?.connected||!w?.onOnyx||w.address!==signer} onClick={()=>void go()}>{busy?'Working…':!adena()?'Adena not detected in this browser':'Sign in Adena'}</button>
    <p role="status">{msg}</p><AttemptLog signer={signer}/></div>;
}

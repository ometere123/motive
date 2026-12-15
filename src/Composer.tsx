import {useState} from 'react';
import {dokimiCount} from '@motive-gno/sdk';
import {reviewPayment} from '@motive-gno/sdk';
import {requireDeployment} from './deployment';
import type {Network} from '@motive-gno/sdk';
import {requireFresh,encodeHandoff,decodeHandoff,type ReviewedTx} from '@motive-gno/sdk';
import {Authorize} from './WalletAuth';
import {fmtGnot,hint,exact} from './units';

export function download(name:string, value:unknown){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
  link.download=name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}

export function takeGoal():string{try{const g=sessionStorage.getItem('motive.goal')??'';sessionStorage.removeItem('motive.goal');return g}catch{return ''}}
const key='motive.onyx.payment';
const blank={signer:'', wrap:'',recipient:'',amount:'',pay:false,reserve:'0',team:[] as {recipient:string,amount:string}[],order:[] as ('register'|'wrap'|'send')[],experiment:undefined as Record<string,string>|undefined};
function saved():typeof blank{
  const h=typeof location!=='undefined'?decodeHandoff(location.hash):undefined;
  if(h)return {...blank,signer:h.signer,wrap:h.wrap,pay:!!h.recipient,recipient:h.recipient??'',amount:h.amount??'',reserve:h.reserve??'0',team:h.team??[],order:h.order??[],experiment:h.experiment};
  try {
    const draft=JSON.parse(localStorage.getItem(key)??'null');
    if(draft && typeof draft.pay==='boolean' && ['signer','wrap','recipient','amount'].every(k=>typeof draft[k]==='string')){
      if(draft.reserve===undefined&&draft.team===undefined)return {...blank,...draft};
      if(typeof draft.reserve==='string'&&Array.isArray(draft.team)&&draft.team.length<=3&&draft.team.every((v:typeof blank.team[number])=>v&&typeof v.recipient==='string'&&typeof v.amount==='string'))return {...blank,...draft,order:[]} as typeof blank;
    }
  } catch { /* invalid local draft */ }
  return blank;
}
export function Composer({network,entry}:{network:Network,entry?:'wrap'|'experiment'}){
  const [goal]=useState(takeGoal);
  const [form,setForm]=useState(()=>{const f=entry?blank:saved();return goal==='pay'||goal==='team'?{...f,pay:true,team:goal==='team'&&!f.team.length?[{recipient:'',amount:''}]:f.team}:f});
  const [experiment,enable]=useState(entry==='experiment'||goal==='experiment'||!!form.experiment);
  const [review,setReview]=useState<Awaited<ReturnType<typeof reviewPayment>>>();
  const [message,notice]=useState('');
  const [busy,setBusy]=useState(false);
  const [walletMsg,setWalletMsg]=useState('');const [link,setLink]=useState('');
  if(network!=='onyx-1')return <section className="simple"><h1>Compose</h1><p>Switch to Onyx to review a payment. Mainnet guard activation is pending.</p></section>;
  const present=([...(experiment?['register']:[]),'wrap',...(form.pay?['send']:[])]) as ('register'|'wrap'|'send')[];
  const order=[...form.order.filter(k=>present.includes(k)),...present.filter(k=>!form.order.includes(k))];
  const moved=order.join()!==present.join();
  const move=(i:number,d:-1|1)=>{const o=[...order];const j=i+d;if(j<0||j>=o.length)return;[o[i],o[j]]=[o[j]!,o[i]!];change({order:o})};
  const ADDR=/^g1[a-z0-9]{38}$/,AMT=/^[1-9][0-9]{0,18}$/;
  const problems=(k:'register'|'wrap'|'send'):string=>{if(k==='wrap')return !ADDR.test(form.signer)?'Enter a valid signer address (g1…).':!AMT.test(form.wrap)||BigInt(form.wrap)<1000n?'Wrap at least 1,000 ugnot (0.001 GNOT).':'';if(k==='send'){if(!ADDR.test(form.recipient))return 'Enter a valid recipient address.';if(!AMT.test(form.amount))return 'Enter a whole-number amount in ugnot.';const t=form.team.findIndex(r=>!ADDR.test(r.recipient)||!AMT.test(r.amount));return t>=0?`Recipient ${t+2} needs a valid address and amount.`:''}return 'Fill in every experiment field; they are checked when you review.'};
  const stepName={register:'Register Dokimi experiment',wrap:'Wrap GNOT into WUGNOT',send:'Send native GNOT'} as const;
  const change=(edit:Partial<typeof blank>)=>{
    setForm({...form,...edit});
    setReview(undefined);
    notice('');
  };
  /** Re-reviews against the live chain first: a stale review is replaced, never signed. Returns an error string to stop before the wallet. */
  async function beforeSign():Promise<string|undefined>{
    if(!review)return 'No review.';
    const fresh=await reviewPayment({...review.intent,network} as never,requireDeployment(network));
    try{requireFresh(review as never,fresh)}catch{setReview(fresh);return 'The chain moved since this review. A fresh review is shown; read it and authorize again. Nothing was sent to your wallet.'}
    return undefined;
  }
  async function check(fields:FormData){
    setBusy(true);setReview(undefined);notice('Checking balances and matching source files…');
    try {
      const {signer,wrap,pay,recipient,amount}=form;
      setReview(await reviewPayment({network,signer,wrap,experiment:experiment?Object.fromEntries(fields):undefined,payment:pay?{recipient,amount}:undefined,team:pay&&form.team.length?form.team:undefined,reserve:pay?form.reserve:undefined,order:moved?order:undefined},requireDeployment(network)));
      notice('');
    } catch(e){ notice(e instanceof Error && e.name!=='ZodError'?e.message:'Check addresses and whole-number amounts.'); }
    finally { setBusy(false); }
  }
  return <section className="page-heading">
    <span className="eyebrow">ONYX · OUTCOME COMPOSER</span>{entry?<h2>{experiment?'Register and wrap':'Wrap GNOT'}</h2>:<h1>Wrap and pay</h1>}
    {!entry&&<p>Wrap GNOT into WUGNOT. Optionally send native GNOT in the same transaction. Both final balances must match or the actions revert. Fees may still apply.</p>}
    <form onChange={()=>{setReview(undefined);notice('')}} onSubmit={e=>{e.preventDefault();void check(new FormData(e.currentTarget))}}>
      <fieldset className="empty stack" disabled={busy}>
        <label>Signer address<input required value={form.signer} onChange={e=>change({signer:e.target.value})} placeholder="g1…"/></label>
        <label>Wrap amount · ugnot<input required inputMode="numeric" value={form.wrap} onChange={e=>change({wrap:e.target.value})} placeholder="Minimum 1,000"/></label>
        <small>{hint(form.wrap)||'Amounts are in ugnot.'} 1 GNOT = 1,000,000 ugnot; wrapping gives you the same amount of WUGNOT. Minimum 1,000 ugnot (0.001 GNOT).</small>
        {!entry&&!form.pay&&<button type="button" className="secondary" aria-pressed={experiment} onClick={()=>{enable(!experiment);change({})}}>{experiment?'Remove experiment':'+ Register a Dokimi experiment'}</button>}
        {experiment&&<>
          <h2>Lock an experiment plan</h2>
          <p>Dokimi registrations are public and permanent. Use genuine research only. This form supports printable English text and whole percentages. The Onyx Dokimi guard is active (GPAS passed) and checks the registered plan.</p>
          <button type="button" className="text-button" onClick={async()=>{setBusy(true);try{notice('Onyx Dokimi experiments · '+await dokimiCount())}catch{notice('Count unavailable.')}finally{setBusy(false)}}}>Read live experiment count</button>
          {['title','hypothesis','metric','control','variant'].map(k=><label key={k}>{k[0].toUpperCase()+k.slice(1)}<input name={k} required maxLength={k==='hypothesis'?400:60} defaultValue={form.experiment?.[k]}/></label>)}
          <label>Direction<select name="direction" defaultValue={form.experiment?.direction}><option>increase</option><option>decrease</option></select></label>
          <label>Target change (%)<input name="target" required type="number" min={1} max={99} defaultValue={form.experiment?.target}/></label>
          <label>Minimum sample<input name="sample" required type="number" min={1} max={9999999} defaultValue={form.experiment?.sample}/></label>
        </>}
        {!entry&&!experiment&&<button className="secondary" type="button" aria-pressed={form.pay} onClick={()=>change({pay:!form.pay})}>{form.pay?'Remove payment':'+ Add native payment'}</button>}
        {form.pay&&<><label>Recipient address<input value={form.recipient} required onChange={e=>change({recipient:e.target.value})}/></label>
          <label>Send amount · ugnot<input value={form.amount} inputMode="numeric" required onChange={e=>change({amount:e.target.value})}/></label><small>{hint(form.amount)}</small>
          {form.team.map((row,i)=><div className="stack" key={i}>
            <label>Recipient {i+2}<input required value={row.recipient} onChange={e=>change({team:form.team.map((t,j)=>j===i?{...t,recipient:e.target.value}:t)})}/></label>
            <label>Amount {i+2} · ugnot<input required inputMode="numeric" value={row.amount} onChange={e=>change({team:form.team.map((t,j)=>j===i?{...t,amount:e.target.value}:t)})}/></label>
            <button type="button" className="text-button" onClick={()=>{const team=[...form.team];const prev=i?team[i-1]:form;team[i]={recipient:prev.recipient,amount:prev.amount};if(i){team[i-1]=row;change({team})}else change({team,recipient:row.recipient,amount:row.amount})}}>Move recipient {i+2} up</button>
            <button type="button" className="text-button" onClick={()=>change({team:form.team.filter((_,j)=>i!==j)})}>Remove recipient {i+2}</button>
          </div>)}
          {form.team.length<3&&<button type="button" className="secondary" onClick={()=>change({team:[...form.team,{recipient:'',amount:''}]})}>Add recipient</button>}
          <label>Keep at least · ugnot<input value={form.reserve} inputMode="numeric" required onChange={e=>change({reserve:e.target.value})}/></label>
          <small>Up to four native payments. The exact wrap amount is separate. No exchange, allowance or swap.</small>
          </>}
        <label>Approval policy<select aria-describedby="policy-note" value="single" onChange={()=>{}}><option value="single">Approve this one transaction only</option></select></label><small id="policy-note">The only supported policy: no standing approval, no allowance, no session key. Your wallet approves each transaction.</small>
        <button className="primary">Review outcome</button>
        <div className="stack" role="group" aria-label="Step order"><strong>Actions in this transaction</strong><small>They run top to bottom, all or nothing. Guards before and after them are added for you and cannot be removed.</small>
          <ol className="actions">{order.map((k,i)=>{const bad=problems(k);return <li key={k}><span><b>{stepName[k]}</b> <span className={bad?'badge warn':'badge ok'}>{bad?'Needs attention':'Ready'}</span>{bad&&<small role="note"> {bad}</small>}</span>
            <span className="rowtools"><button type="button" className="text-button" aria-label={`Move ${stepName[k]} up`} disabled={i===0} onClick={()=>move(i,-1)}>↑</button><button type="button" className="text-button" aria-label={`Move ${stepName[k]} down`} disabled={i===order.length-1} onClick={()=>move(i,1)}>↓</button>
            {k==='wrap'?<small>required</small>:<button type="button" className="text-button" aria-label={`Remove ${stepName[k]}`} onClick={()=>k==='register'?(enable(false),change({})):change({pay:false})}>Remove</button>}</span></li>})}</ol>
          {experiment&&<small role="note">Dependency: a Dokimi registration cannot be combined with a native payment in the same review, so payments are unavailable while it is included.</small>}
          {form.pay&&<small role="note">Dependency: the payment is made from your native balance after the wrap, so your balance must cover the wrap, every payment and the fee. The final balances are checked on-chain.</small>}
        </div>
        {!entry&&!experiment&&<button type="button" className="text-button" onClick={()=>{try{localStorage.setItem(key,JSON.stringify(form));notice('Draft saved on this device.')}catch{notice('Storage unavailable.')}}}>Save draft</button>}
        {!entry&&<button type="button" className="text-button" onClick={()=>{localStorage.removeItem(key);enable(false);change(blank)}}>Clear draft</button>}
      </fieldset>
    </form>
    <p role="status">{message}</p>
    {review&&<article className="empty stack">
      <span className="eyebrow">REVIEW · SIGNATURE REQUIRED</span>
      <h2>Review: what you are about to do</h2>
      <Summary review={review as never}/>
      <details><summary>Technical details</summary>
      <p>Gas limit {review.tx.fee.gas_wanted}. Fee 100,000 ugnot. Storage capped per call. No token approvals. Observed near block {review.observed.height}. Deadline block {review.deadline}. Maximum debit {review.maxCost} ugnot. {review.finalWrapped} WUGNOT units required at the end.</p>
      <dl className="facts"><dt>Atomicity</dt><dd>Atomic: one transaction. If any message or guard fails, every effect in it is reverted (the fee is still charged). Nothing here spans several transactions, and no rollback of a committed transaction is promised.</dd>
        <dt>Enforcement tier</dt><dd>On-chain guard realm checks the final native balance and WUGNOT balance after the actions; a stale or unsupported requirement stops review and cannot be overridden.</dd>
        <dt>Approval scope</dt><dd>This transaction only, signer {review.intent.signer}, account sequence {review.sequence}, until the deadline above. No token approval is granted.</dd>
        <dt>Preflight</dt><dd>Reads made near block {review.observed.height} (node observation). No simulation was run by this page; any wallet or node dry-run is a preview and not a receipt. The real outcome is known only after commit.</dd></dl>
      <p>Single Onyx transaction · on-chain checks. The wrap uses exactly {review.intent.wrap} ugnot. Minimum retained native balance {review.intent.reserve??'0'} ugnot.</p>
      <details><summary>Exact unsigned transaction</summary><pre className="render">{JSON.stringify(review.tx,null,2)}</pre></details>
      <small>Account {review.account} · sequence {review.sequence}<br/>Review SHA-256 · {review.sha256}</small></details>
      <Conditions msgs={review.tx.msg as never}/>
      <h3>What happens, in order</h3><ol>{review.tx.msg.map((m,i)=><li key={i}>{'func' in m?m.func+' · '+m.args.join(' → '):'Send '+m.amount+' to '+m.to_address}</li>)}</ol>
      <p>Desktop handoff. Open the intent on your own computer and refresh the review before signing. The same guard pattern is proven on Onyx for registry, payment and Dokimi + WUGNOT flows (see Proof); this exact form has not been executed publicly by a user wallet.</p>
      <button className="secondary" onClick={()=>download('motive-review.json',review)}>Save review for verification</button>
      <button className="secondary" onClick={()=>download('motive-intent.json',review.intent)}>Export unsigned intent</button>
      <h3>Authorize in your own wallet</h3>
      <p>MOTIVE never holds your keys. Your wallet shows and signs exactly the messages above. The wallet account must equal the signer address and be on Onyx; otherwise nothing is requested.</p>
      <Authorize tx={review.tx as unknown as ReviewedTx} signer={review.intent.signer} sha={review.sha256} deadline={review.deadline} kind={experiment?'composer:register+wrap':form.pay?'composer:wrap+pay':'composer:wrap'} before={beforeSign}/>
      <button className="secondary" onClick={()=>{const i=review.intent;setLink(encodeHandoff({signer:i.signer,wrap:i.wrap,network:'onyx-1',...(i.payment?{recipient:i.payment.recipient,amount:i.payment.amount}:{}),...(i.reserve?{reserve:i.reserve}:{}),...(i.team?.length?{team:i.team}:{}),...(i.experiment?{experiment:i.experiment as Record<string,string>}:{}),...(i.order?{order:i.order}:{})},location.origin))}}>Create cross-device handoff link</button>
      {link&&<><p>Open this link on the device that holds your wallet. It carries only the unsigned intent in the URL fragment (never sent to any server) and that device recomputes a fresh review before anything can be signed.</p><input readOnly value={link} aria-label="Handoff link" onFocus={e=>e.currentTarget.select()}/><button className="text-button" onClick={()=>{void navigator.clipboard?.writeText(link).then(()=>setWalletMsg('Link copied.'),()=>setWalletMsg('Copy failed; select the link and copy it manually.'))}}>Copy link</button></>}
      <p role="status">{walletMsg}</p>
    </article>}
  </section>;
}

type GM={'@type':string;func?:string;args?:string[]};
const label:Record<string,string>={AssertDeadline:'Deadline',AssertNativeExact:'Native GNOT balance',AssertWugnotExact:'WUGNOT balance',AssertNativeAtLeast:'Minimum native balance'};
/** Explicit condition cards derived only from the guard messages inside the reviewed transaction: what must be true at the start and at the end, or everything reverts. */
function Conditions({msgs}:{msgs:GM[]}){
  const g=msgs.filter(m=>m.func?.startsWith('Assert'));
  const seen:Record<string,number>={};const total:Record<string,number>={};g.forEach(m=>{total[m.func!]=(total[m.func!]??0)+1});
  return <section aria-label="Conditions" className="stack"><strong>Conditions that must hold</strong><div className="cards">
    {g.map((m,i)=>{const k=m.func!;const n=seen[k]=(seen[k]??0)+1;const when=k==='AssertDeadline'?'Before commit':total[k]===1?'At the end':n===1?'At the start':'At the end (required)';
      const a=m.args??[];const body=k==='AssertDeadline'?`Block height must not pass ${a[1]}.`:`${label[k]??k} of ${(a[1]??'').slice(0,12)}… must be exactly ${a[2]}${k==='AssertNativeAtLeast'?' or more':''}.`;
      return <div key={i} className="card"><small>{when}</small><p>{body}</p></div>})}
    <div className="card"><small>If any condition fails</small><p>The whole transaction reverts. Fees may still be charged.</p></div></div></section>;
}

type Rv={intent:{signer:string;wrap:string;experiment?:{title:string};payment?:{recipient:string;amount:string};team?:{recipient:string;amount:string}[];reserve?:string};maxCost:string;finalWrapped:string;deadline:string;observed:{height:string}};
/** Plain-language summary first: what you do, what you spend, what you get, what protects you, what happens on failure. Technical detail is behind disclosure. */
function Summary({review}:{review:Rv}){
  const i=review.intent;const sends=[...(i.payment?[i.payment]:[]),...(i.team??[])];
  const sendTotal=sends.reduce((a,t)=>a+BigInt(t.amount),0n);
  const short=(a:string)=>a.slice(0,9)+'…'+a.slice(-4);
  return <div className="summary stack">
    <div className="cards">
      <div className="card"><small>You are doing</small><ul>
        <li>Wrapping <b>{fmtGnot(i.wrap)}</b> into WUGNOT</li>
        {i.experiment&&<li>Registering a public, permanent research experiment: “{i.experiment.title}”</li>}
        {sends.map((t,k)=><li key={k}>Sending <b>{fmtGnot(t.amount)}</b> to {short(t.recipient)}</li>)}</ul></div>
      <div className="card"><small>You are spending</small><p><b>{fmtGnot(BigInt(i.wrap)+sendTotal)}</b> of your balance, plus fees. Worst case, including the network fee and storage deposit: <b>{fmtGnot(review.maxCost)}</b>.</p></div>
      <div className="card"><small>You will have</small><p>{fmtGnot(review.finalWrapped,'WUGNOT')} in your wallet after this runs{sends.length?`, and the recipient${sends.length>1?'s':''} will have received ${fmtGnot(sendTotal)}`:''}.</p></div>
      <div className="card"><small>If a condition fails</small><p>Nothing is kept: every step is undone. You still pay the network fee (0.1 GNOT).</p></div>
    </div>
    <small>Valid until block {review.deadline} (observed at block {review.observed.height}). Exact base units: wrap {exact(i.wrap)}; most you can spend {exact(review.maxCost)}.</small>
  </div>;
}

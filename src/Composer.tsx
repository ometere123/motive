import {useState} from 'react';
import {dokimiCount} from '@motive-gno/sdk';
import {reviewPayment} from '@motive-gno/sdk';
import {requireDeployment} from './deployment';
import type {Network} from '@motive-gno/sdk';

export function download(name:string, value:unknown){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
  link.download=name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}

const key='motive.onyx.payment';
const blank={signer:'', wrap:'',recipient:'',amount:'',pay:false,reserve:'0',team:[] as {recipient:string,amount:string}[]};
function saved():typeof blank{
  try {
    const draft=JSON.parse(localStorage.getItem(key)??'null');
    if(draft && typeof draft.pay==='boolean' && ['signer','wrap','recipient','amount'].every(k=>typeof draft[k]==='string')){
      if(draft.reserve===undefined&&draft.team===undefined)return {...blank,...draft};
      if(typeof draft.reserve==='string'&&Array.isArray(draft.team)&&draft.team.length<=3&&draft.team.every((v:typeof blank.team[number])=>v&&typeof v.recipient==='string'&&typeof v.amount==='string'))return draft as typeof blank;
    }
  } catch { /* invalid local draft */ }
  return blank;
}
export function Composer({network,entry}:{network:Network,entry?:'wrap'|'experiment'}){
  const [experiment,enable]=useState(entry==='experiment');
  const [form,setForm]=useState(entry?blank:saved);
  const [review,setReview]=useState<Awaited<ReturnType<typeof reviewPayment>>>();
  const [message,notice]=useState('');
  const [busy,setBusy]=useState(false);
  if(network!=='onyx-1')return <section className="simple"><h1>Compose</h1><p>Switch to Onyx to review a payment. Mainnet guard activation is pending.</p></section>;
  const change=(edit:Partial<typeof blank>)=>{
    setForm({...form,...edit});
    setReview(undefined);
    notice('');
  };
  async function check(fields:FormData){
    setBusy(true);setReview(undefined);notice('Checking balances and matching source files…');
    try {
      const {signer,wrap,pay,recipient,amount}=form;
      setReview(await reviewPayment({network,signer,wrap,experiment:experiment?Object.fromEntries(fields):undefined,payment:pay?{recipient,amount}:undefined,team:pay&&form.team.length?form.team:undefined,reserve:pay?form.reserve:undefined},requireDeployment(network)));
      notice('');
    } catch(e){ notice(e instanceof Error && e.name!=='ZodError'?e.message:'Check addresses and whole-number amounts.'); }
    finally { setBusy(false); }
  }
  return <section className="page-heading">
    <p role="status">Deployment identity reset in progress. The previous guard is historical. Save drafts while the new signer is established.</p>
    <span className="eyebrow">ONYX · OUTCOME COMPOSER</span>{entry?<h2>{experiment?'Register and wrap':'Wrap GNOT'}</h2>:<h1>Wrap and pay</h1>}
    {!entry&&<p>Wrap GNOT into WUGNOT. Optionally send native GNOT in the same transaction. Both final balances must match or the actions revert. Fees may still apply.</p>}
    <form onChange={()=>{setReview(undefined);notice('')}} onSubmit={e=>{e.preventDefault();void check(new FormData(e.currentTarget))}}>
      <fieldset className="empty stack" disabled={busy}>
        <label>Signer address<input required value={form.signer} onChange={e=>change({signer:e.target.value})} placeholder="g1…"/></label>
        <label>Wrap amount · ugnot<input required inputMode="numeric" value={form.wrap} onChange={e=>change({wrap:e.target.value})} placeholder="Minimum 1,000"/></label>
        <small>1 GNOT = 1,000,000 ugnot. Wrapping credits one WUGNOT unit per ugnot.</small>
        {!entry&&!form.pay&&<button type="button" className="secondary" aria-pressed={experiment} onClick={()=>{enable(!experiment);change({})}}>{experiment?'Remove experiment':'+ Register a Dokimi experiment'}</button>}
        {experiment&&<>
          <h2>Lock an experiment plan</h2>
          <p>Dokimi registrations are public and permanent. Use genuine research only. This form supports printable English text and whole percentages. The Onyx Dokimi guard requires activation.</p>
          <button type="button" className="text-button" onClick={async()=>{setBusy(true);try{notice('Onyx Dokimi experiments · '+await dokimiCount())}catch{notice('Count unavailable.')}finally{setBusy(false)}}}>Read live experiment count</button>
          {['title','hypothesis','metric','control','variant'].map(k=><label key={k}>{k[0].toUpperCase()+k.slice(1)}<input name={k} required maxLength={k==='hypothesis'?400:60}/></label>)}
          <label>Direction<select name="direction"><option>increase</option><option>decrease</option></select></label>
          <label>Target change (%)<input name="target" required type="number" min={1} max={99}/></label>
          <label>Minimum sample<input name="sample" required type="number" min={1} max={9999999}/></label>
        </>}
        {!entry&&!experiment&&<button className="secondary" type="button" aria-pressed={form.pay} onClick={()=>change({pay:!form.pay})}>{form.pay?'Remove payment':'+ Add native payment'}</button>}
        {form.pay&&<><label>Recipient address<input value={form.recipient} required onChange={e=>change({recipient:e.target.value})}/></label>
          <label>Send amount · ugnot<input value={form.amount} inputMode="numeric" required onChange={e=>change({amount:e.target.value})}/></label>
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
        <button className="primary">Review outcome</button>
        {!entry&&!experiment&&<button type="button" className="text-button" onClick={()=>{try{localStorage.setItem(key,JSON.stringify(form));notice('Draft saved on this device.')}catch{notice('Storage unavailable.')}}}>Save draft</button>}
        {!entry&&<button type="button" className="text-button" onClick={()=>{localStorage.removeItem(key);enable(false);change(blank)}}>Clear draft</button>}
      </fieldset>
    </form>
    <p role="status">{message}</p>
    {review&&<article className="empty stack">
      <span className="eyebrow">REVIEW · SIGNATURE REQUIRED</span>
      <h2>{review.finalWrapped} WUGNOT units required</h2>
      <strong>Maximum debit {review.maxCost} ugnot</strong>
      <p>Gas limit {review.tx.fee.gas_wanted}. Fee 100,000 ugnot. Storage capped per call below. No token approvals. Observed near block {review.observed.height}. Deadline {review.deadline}.</p>
      <p>Single Onyx transaction · on-chain checks. The wrap uses exactly {review.intent.wrap} ugnot. Minimum retained native balance {review.intent.reserve??'0'} ugnot.</p>
      <ol>{review.tx.msg.map((m,i)=><li key={i}>{'func' in m?m.func+' · '+m.args.join(' → '):'Send '+m.amount+' to '+m.to_address}</li>)}</ol>
      <details><summary>Exact unsigned transaction</summary><pre className="render">{JSON.stringify(review.tx,null,2)}</pre></details>
      <small>Account {review.account} · sequence {review.sequence}<br/>Review SHA-256 · {review.sha256}</small>
      <p>Desktop handoff. Open the intent on your own computer and refresh the review before signing. Public execution and simulation for this workflow are untested.</p>
      <button className="secondary" onClick={()=>download('motive-review.json',review)}>Save review for verification</button>
      <button className="primary" onClick={()=>download('motive-intent.json',review.intent)}>Export unsigned intent</button>
    </article>}
  </section>;
}

import {useState} from 'react';
import {importRecipe,exampleRecipe,encodeHandoff} from '@motive-gno/sdk';
/** Import a recipe, edit its parameters, and hand the resulting intent to the normal Composer review. A recipe can never add messages. */
export function RecipePanel(){
 const [text,setText]=useState(()=>{try{const t=sessionStorage.getItem('motive.recipeImport');sessionStorage.removeItem('motive.recipeImport');return t&&t.length<=64000?t:''}catch{return ''}});const [vals,setVals]=useState<Record<string,string>>({});const [signer,setSigner]=useState('');const [msg,setMsg]=useState('');
 const plan=text?importRecipe(text):undefined;
 function go(){if(!plan||!plan.ok)return;const r=plan.intent(vals,signer);if(!r.ok){setMsg(r.reason);return}
  const link=encodeHandoff(r.handoff,location.origin);location.assign(link.slice(link.indexOf('/compose')));location.reload()}
 return <details className="empty stack" open={!!text||undefined}><summary><strong>Use a recipe</strong></summary>
  <p>A recipe names reviewed steps and parameters. MOTIVE builds every message and the final guards itself; you review the result before any wallet request.</p>
  <button type="button" className="text-button" onClick={()=>{setText(JSON.stringify(exampleRecipe,null,2));setMsg('')}}>Load example recipe</button>
  <label>Recipe JSON<textarea value={text} onChange={e=>{setText(e.target.value.slice(0,64000));setMsg('')}} rows={6} className="mono"/></label>
  {plan&&!plan.ok&&<p className="error" role="alert">{plan.reason}</p>}
  {plan&&plan.ok&&<div className="stack"><strong>{plan.title}</strong>
   <label>Your signer address<input value={signer} onChange={e=>setSigner(e.target.value.trim())} placeholder="g1…"/></label>
   {plan.parameters.map(p=><label key={p.id}>{p.id} ({p.type==='uint'?'whole number, ugnot':p.type})<input value={vals[p.id]??''} onChange={e=>setVals({...vals,[p.id]:e.target.value})}/></label>)}
   <button type="button" className="secondary" onClick={go}>Prepare for review</button></div>}
  <p role="status">{msg}</p></details>
}

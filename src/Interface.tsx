import {useState} from 'react';
import {interfaces,typedValue} from '../packages/core/interface';
import {Composer} from './Composer';
import {token,dokimi} from '../packages/core/onyx';

export function Interface({functions,realm,onyx}:{functions:ReturnType<typeof interfaces>,realm:string,onyx:boolean}){
 const [index,choose]=useState(-1);
 const [note,setNote]=useState('');
 const fn=functions[index];
 const wrap=onyx&&realm===token&&fn?.name==='Deposit';
 const register=onyx&&realm===dokimi&&fn?.name==='Register';
 return <div className="stack">
   <div className="functions">{functions.map((f,i)=><button key={i} className="secondary" aria-pressed={i===index} onClick={()=>{choose(i===index?-1:i);setNote('')}}>{f.name}</button>)}</div>
   {fn&&<article key={index}>
     {wrap||register?<Composer network="onyx-1" entry={register?'experiment':'wrap'}/>:fn.manual?
     <form className="stack" onChange={()=>setNote('')} onSubmit={e=>{
       e.preventDefault();
       const values=new FormData(e.currentTarget);
       const invalid=fn.fields.find((f,i)=>!typedValue(f.Type,String(values.get(String(i)))));
       setNote(invalid?'Check '+invalid.Name+' for type '+invalid.Type+'.':'Types match the advertised interface. No call was sent.');
     }}>
       <strong>{fn.name} · inspect only</strong>
       <p>Check argument types locally. This function has no reviewed execution adapter.</p>
       {fn.fields.map((f,i)=><label key={i}>{f.Name} · {f.Type}{f.Type==='bool'?<select name={String(i)}><option>false</option><option>true</option></select>:<input name={String(i)} maxLength={512} autoComplete="off"/>}</label>)}
       {fn.fields.length>0&&<button className="secondary">Check argument types</button>}
       <p role="status">{note}</p>
     </form>:<p>Unsupported signature. No call available.</p>}
   </article>}
 </div>
}

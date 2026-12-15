import {loadAttempts} from '@motive-gno/sdk';
const goals:{id:string;title:string;text:string;tag:string}[]=[
  {id:'wrap',title:'Wrap GNOT',text:'Turn GNOT into WUGNOT, the token other Gno apps use.',tag:'Finance · Works on Onyx'},
  {id:'pay',title:'Send GNOT',text:'Send GNOT to someone, with your final balance protected.',tag:'Payments · Works on Onyx'},
  {id:'team',title:'Pay a team',text:'Pay up to four people in a single all-or-nothing transaction.',tag:'Payments · Works on Onyx'},
  {id:'experiment',title:'Register a research experiment',text:'Lock a public experiment plan on Dokimi and wrap in one step.',tag:'Research · Works on Onyx'},
  {id:'compose',title:'Build your own transaction',text:'Choose and order reviewed actions yourself: wrap, pay, register.',tag:'Compose · Works on Onyx'},
  {id:'explore',title:'Explore apps',text:'Browse reviewed apps and the read-only realm directory.',tag:'Discover · No wallet needed'},
  {id:'recipe',title:'Saved and shared recipes',text:'Start from a recipe another publisher shared, change the numbers, review it.',tag:'Community · Works on Onyx'},
];
/** Task-first entry points. Each card opens a form for a workflow that has actually been reviewed and executed on Onyx. */
export function Tasks({go}:{go:(goal:string)=>void}){
  return <section aria-labelledby="tasks-h"><div className="section-title"><div><span className="eyebrow">START HERE</span><h2 id="tasks-h">What do you want to do?</h2></div></div>
    <div className="tasks">{goals.map(g=><button key={g.id} className="task" onClick={()=>go(g.id)}><b>{g.title}</b><span>{g.text}</span><small>{g.tag}</small></button>)}</div>
    <p className="muted">You review everything first, then approve in your own wallet. You can try this on Onyx testnet; no real funds are involved.</p></section>;
}
const ago=(iso:string)=>{const m=Math.max(0,Math.round((Date.now()-Date.parse(iso))/60000));return m<1?'just now':m<60?`${m} min ago`:m<1440?`${Math.round(m/60)} h ago`:`${Math.round(m/1440)} d ago`};
const words:Record<string,string>={prepared:'Preparing',requested:'Waiting for your wallet',returned:'Sent — check the result',rejected:'Rejected in wallet',unknown:'Needs checking',reconciled:'Confirmed against your plan',mismatch:'Did not match your plan',abandoned:'Released'};
/** Recent wallet activity on this device (no keys; only the reviewed plan and its state). */
export function Recent({go}:{go:()=>void}){
  let list:ReturnType<typeof loadAttempts>=[];try{list=loadAttempts(localStorage).slice(0,4)}catch{/* none */}
  if(!list.length)return null;
  return <section aria-labelledby="recent-h"><div className="section-title"><div><span className="eyebrow">RECENT</span><h2 id="recent-h">Recent activity on this device</h2></div></div>
    <ul>{list.map(a=><li key={a.id}>{a.kind.replace('composer:','').replace('studio:','publisher: ')} · {words[a.state]??a.state} · {ago(a.updatedAt)}</li>)}</ul>
    <button className="text-button" onClick={go}>Open Activity →</button></section>;
}

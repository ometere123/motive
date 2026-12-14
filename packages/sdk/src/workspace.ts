import {z} from 'zod';
import {isRealmPath, manifestSchema, type Manifest} from '@motive-gno/schema';
/** Portable workspace: pins, installed apps and recent observations. Contains no keys, no secrets and no wallet data. */
const hash=z.string().regex(/^[A-Za-z0-9+/]{43}=$/);const height=z.string().regex(/^[1-9][0-9]{0,18}$/);
const attempt=z.object({height,hash,result:z.enum(['success','failure']),observedAt:z.string().max(40)}).strict();
export const workspaceSchema=z.object({
 format:z.literal('motive-workspace'),version:z.literal(1),
 pins:z.array(z.string().refine(isRealmPath)).max(100),
 installed:z.object({'onyx-1':z.array(manifestSchema).max(24),'gnoland-1':z.array(manifestSchema).max(24)}).strict(),
 activity:z.object({'onyx-1':z.array(attempt).max(30),'gnoland-1':z.array(attempt).max(30)}).strict(),
}).strict().superRefine((w,ctx)=>{for(const n of ['onyx-1','gnoland-1'] as const)if(w.installed[n].some(m=>m.network!==n))ctx.addIssue({code:'custom',message:`App network differs from ${n}`})});
export type Workspace=z.infer<typeof workspaceSchema>;
export function exportWorkspace(read:(key:string)=>string|null):Workspace{
 const arr=(k:string)=>{try{const v=JSON.parse(read(k)??'[]');return Array.isArray(v)?v:[]}catch{return []}};
 const apps=(n:'onyx-1'|'gnoland-1')=>arr('motive.installed.'+n).flatMap(x=>{const r=manifestSchema.safeParse(x);return r.success&&r.data.network===n?[r.data]:[]}).slice(0,24);
 const act=(n:'onyx-1'|'gnoland-1')=>arr('motive.activity.'+n).flatMap(x=>{const r=attempt.safeParse(x);return r.success?[r.data]:[]}).slice(0,30);
 return {format:'motive-workspace',version:1,pins:arr('motive.pins').filter((p):p is string=>typeof p==='string'&&isRealmPath(p)).slice(0,100),
  installed:{'onyx-1':apps('onyx-1'),'gnoland-1':apps('gnoland-1')},activity:{'onyx-1':act('onyx-1'),'gnoland-1':act('gnoland-1')}};
}
/** Strictly validates untrusted JSON. Returns the exact key/value pairs to write, or an error; nothing partial is ever applied. */
export function parseWorkspace(text:string):{ok:true;writes:Record<string,string>;summary:string}|{ok:false;reason:string}{
 if(text.length>2_000_000)return {ok:false,reason:'File is too large to be a MOTIVE workspace.'};
 let v:unknown;try{v=JSON.parse(text)}catch{return {ok:false,reason:'Not valid JSON.'}}
 const r=workspaceSchema.safeParse(v);if(!r.success)return {ok:false,reason:'Not a valid MOTIVE workspace: '+(r.error.issues[0]?.message??'unexpected content')};
 const w=r.data;
 return {ok:true,writes:{'motive.pins':JSON.stringify(w.pins),'motive.installed.onyx-1':JSON.stringify(w.installed['onyx-1']),'motive.installed.gnoland-1':JSON.stringify(w.installed['gnoland-1']),
  'motive.activity.onyx-1':JSON.stringify(w.activity['onyx-1']),'motive.activity.gnoland-1':JSON.stringify(w.activity['gnoland-1'])},
  summary:`${w.pins.length} pinned realms, ${w.installed['onyx-1'].length+w.installed['gnoland-1'].length} installed apps, ${w.activity['onyx-1'].length+w.activity['gnoland-1'].length} observed transactions`};
}
/** What an installed app can do, derived only from its manifest. A manifest never grants signing, sending or custody. */
export function permissionsOf(m:Manifest){
 const reads=m.components.filter(c=>c.type==='read').length,actions=m.components.filter(c=>c.type==='action').map(c=>(c as {adapterId:string}).adapterId);
 return {reads,actions,canSign:false as const,canHoldKeys:false as const,note:actions.length?`Can propose ${actions.length} reviewed action${actions.length>1?'s':''} (${actions.join(', ')}); each is reviewed by MOTIVE and needs your wallet approval.`:'Read-only: can display data and cannot propose transactions.'};
}

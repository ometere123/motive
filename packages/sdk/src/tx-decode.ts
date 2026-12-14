import {compareDecodedTransaction} from './transaction-comparison.ts';
/** Minimal protobuf-style reader for Gno transaction bytes (bank send and vm call only; other message types are reported, not trusted). */
type Field={n:number;w:number;v:bigint|Uint8Array};
function read(b:Uint8Array):Field[]{
 const out:Field[]=[];let i=0;
 const varint=()=>{let r=0n,s=0n;for(let k=0;k<10;k++){if(i>=b.length)throw new Error('Truncated transaction');const c=b[i++];r|=BigInt(c&127)<<s;if(!(c&128))return r;s+=7n}throw new Error('Bad varint')};
 while(i<b.length){const key=Number(varint());const n=key>>3,w=key&7;
  if(w===0)out.push({n,w,v:varint()});
  else if(w===2){const l=Number(varint());if(i+l>b.length)throw new Error('Truncated transaction');out.push({n,w,v:b.subarray(i,i+l)});i+=l}
  else throw new Error('Unsupported wire type');}
 return out;
}
const td=new TextDecoder('utf-8',{fatal:true});
const str=(f:Field)=>td.decode(f.v as Uint8Array);
const all=(fs:Field[],n:number)=>fs.filter(f=>f.n===n&&f.w===2);
const one=(fs:Field[],n:number)=>{const x=all(fs,n);return x.length?str(x[0]):''};
export type DecodedTx={msg:Record<string,unknown>[];fee:{gas_wanted:string;gas_fee:string};memo:string;signatures:{pubKeyType:string;pubKeyBase64:string}[];unsupported:string[]};
export function decodeTransaction(base64:string):DecodedTx{
 const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
 const t=read(bytes);const msg:Record<string,unknown>[]=[],unsupported:string[]=[];
 for(const m of all(t,1)){
  const any=read(m.v as Uint8Array);const url=one(any,1);const body=read(any.find(f=>f.n===2)?.v as Uint8Array??new Uint8Array());
  if(url==='/bank.MsgSend')msg.push({'@type':url,from_address:one(body,1),to_address:one(body,2),amount:one(body,3)});
  else if(url==='/vm.m_call')msg.push({'@type':url,caller:one(body,1),send:one(body,2),max_deposit:one(body,3),pkg_path:one(body,4),func:one(body,5),args:all(body,6).map(str)});
  else{unsupported.push(url);msg.push({'@type':url})}
 }
 const feeF=all(t,2)[0]?read(all(t,2)[0].v as Uint8Array):[];
 const raw=(feeF.find(f=>f.n===1&&f.w===0)?.v as bigint|undefined)??0n;const gw=(raw>>1n)^-(raw&1n); // Gno amino encodes int64 as zigzag
 const signatures=all(t,3).map(s=>{const sf=read(s.v as Uint8Array);const pk=sf.find(f=>f.n===1);const pf=pk?read(pk.v as Uint8Array):[];const key=pf.find(f=>f.n===2);
  const kb=key?read(key.v as Uint8Array).find(f=>f.n===1)?.v as Uint8Array|undefined:undefined;
  return {pubKeyType:one(pf,1),pubKeyBase64:kb?btoa(String.fromCharCode(...kb)):''}});
 return {msg,fee:{gas_wanted:String(gw),gas_fee:one(feeF,2)},memo:one(t,4),signatures,unsupported};
}
/** Compare decoded on-chain bytes with the intended plan. Result only says the decoded fields equal; inclusion and signature validity remain node-reported. */
export function verifyDecodedAgainstIntent(base64:string,intended:unknown,signer:string){
 let d:DecodedTx;try{d=decodeTransaction(base64)}catch(e){return {matches:false,reason:e instanceof Error?e.message:'Undecodable transaction',decoded:null}}
 if(d.unsupported.length)return {matches:false,reason:`Unsupported message type: ${d.unsupported[0]}`,decoded:d};
 const c=compareDecodedTransaction(intended,{msg:d.msg,fee:d.fee,memo:d.memo,signatures:d.signatures},signer);
 return {...c,decoded:d};
}

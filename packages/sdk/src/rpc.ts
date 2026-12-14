import { z } from 'zod';
import { isRealmPath } from '@motive-gno/schema';
import { isGnoAddress } from '@motive-gno/schema';

export type Network = 'gnoland-1' | 'onyx-1';
const endpoints: Record<Network, string> = {
  'gnoland-1': 'https://rpc.gno.land',
  'onyx-1': 'https://rpc.latest.testnets.gno.land',
};
const maxResponseBytes = 256_000;
const statusSchema = z.object({ result: z.object({node_info: z.object({network:z.string()}), sync_info: z.object({latest_block_height:z.string(),catching_up:z.boolean()})}) });
const responseSchema = z.object({result:z.object({response:z.object({ResponseBase:z.object({Error:z.unknown().refine(x=>x!==undefined),Data:z.string().nullable().optional()})})})});

type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;
async function readJson(url: string, fetcher: Fetcher, signal: AbortSignal, cap = maxResponseBytes): Promise<unknown> {
  const res = await fetcher(url, {signal, credentials:'omit', redirect:'error'});
  if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
  if (!res.body) throw new Error('RPC response body unavailable');
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > cap) { await reader.cancel(); throw new Error('RPC response too large'); }
      chunks.push(part.value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)) as unknown; } catch { throw new Error('Invalid RPC JSON'); }
}

// Public observations are not proofs. Each request has an explicit timeout, fixed
// origin and bounded response. This module has no transaction or arbitrary qeval API.
export async function getStatus(network: Network, fetcher: Fetcher = fetch, timeoutMs = 8000) {
  const raw = await readJson(`${endpoints[network]}/status`, fetcher, AbortSignal.timeout(timeoutMs));
  const parsed = statusSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Invalid RPC status response');
  const {node_info, sync_info} = parsed.data.result;
  if (node_info.network !== network) throw new Error('RPC network mismatch');
  return {network, height: sync_info.latest_block_height, catchingUp: sync_info.catching_up};
}

export async function getRealmFunctions(network: Network, path: string, fetcher: Fetcher = fetch, timeoutMs = 8000): Promise<unknown> {
  if (!isRealmPath(path)) throw new Error('Invalid realm path');
  const params = new URLSearchParams({path: JSON.stringify('vm/qfuncs'), data: JSON.stringify(btoa(path))});
  const raw = await readJson(`${endpoints[network]}/abci_query?${params}`, fetcher, AbortSignal.timeout(timeoutMs));
  const parsed = responseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Invalid ABCI response');
  const base = parsed.data.result.response.ResponseBase;
  if (base.Error != null) throw new Error('ABCI query failed');
  if (!base.Data) throw new Error('Realm functions unavailable');
  try {
    const bytes = Uint8Array.from(atob(base.Data), c => c.charCodeAt(0));
    const decoded = new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    const functions: unknown = JSON.parse(decoded);
    if (!Array.isArray(functions) || functions.length > 512) throw new Error();
    return functions;
  } catch { throw new Error('Invalid realm functions data'); }
}

export async function renderRealm(network: Network, path: string, fetcher: Fetcher = fetch, timeoutMs = 8000, route = ""): Promise<string> {
  if (route && !/^[0-9]{1,6}$/.test(route) && !(route.startsWith("balance/") && isGnoAddress(route.slice(8)))) throw new Error("Unsupported render route");
  if (!isRealmPath(path)) throw new Error('Invalid realm path');
  const params = new URLSearchParams({path: JSON.stringify('vm/qrender'), data: JSON.stringify(btoa(`${path}:${route}`))});
  const raw = await readJson(`${endpoints[network]}/abci_query?${params}`, fetcher, AbortSignal.timeout(timeoutMs));
  const parsed = responseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Invalid ABCI response');
  const base = parsed.data.result.response.ResponseBase;
  if (base.Error != null || !base.Data) throw new Error('Realm render unavailable');
  try { return new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(base.Data), c => c.charCodeAt(0))); }
  catch { throw new Error('Invalid realm render data'); }
}

/** One bounded prefix query. Reaching the limit means results may be incomplete. */
export async function discoverRealms(network: Network, fetcher: Fetcher = fetch, timeoutMs = 8000, limit=10_000) {
  const status=await getStatus(network,fetcher,timeoutMs);
  if(status.catchingUp) throw new Error('RPC node is catching up');
  if(!Number.isInteger(limit)||limit<1||limit>10000)throw Error('Invalid discovery limit');
  const params=new URLSearchParams({path:JSON.stringify(`vm/qpaths?limit=${limit}`),data:JSON.stringify(btoa('gno.land/r/'))});
  const raw=await readJson(`${endpoints[network]}/abci_query?${params}`,fetcher,AbortSignal.timeout(timeoutMs),1_500_000);
  const parsed=responseSchema.safeParse(raw);
  if(!parsed.success || parsed.data.result.response.ResponseBase.Error != null) throw new Error('Discovery query failed');
  const data=parsed.data.result.response.ResponseBase.Data;
  if(data==null) throw new Error('Discovery response unavailable');
  let text:string;
  try {text=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(data),c=>c.charCodeAt(0)))} catch {throw new Error('Invalid discovery response')}
  const entries=text.split('\n').map(x=>x.trim()).filter(Boolean);
  if(entries.length>limit || entries.some(x=>!isRealmPath(x)) || new Set(entries).size!==entries.length) throw new Error('Invalid discovery paths');
  return {network,nodeHeightBeforeQuery:status.height,observedAt:new Date().toISOString(),paths:entries,mayBeIncomplete:entries.length===limit||text.length+257>=1048576};
}

/** Public account observation only; address possession is not authentication. */
export async function getNativeAccount(network:Network,address:string,fetcher:Fetcher=fetch,timeoutMs=8000) {
  if(!isGnoAddress(address)) throw new Error('Invalid Gno address');
  const status=await getStatus(network,fetcher,timeoutMs);
  if(status.catchingUp)throw new Error('RPC node is catching up');
  const params=new URLSearchParams({path:JSON.stringify(`auth/accounts/${address}`),data:JSON.stringify('')});
  const raw=await readJson(`${endpoints[network]}/abci_query?${params}`,fetcher,AbortSignal.timeout(timeoutMs));
  const parsed=responseSchema.safeParse(raw);
  if(!parsed.success||parsed.data.result.response.ResponseBase.Error!=null)throw new Error('Account query failed');
  const data=parsed.data.result.response.ResponseBase.Data;
  if(!data)throw new Error('Account response unavailable');
  let payload:unknown;
  try{payload=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(data),c=>c.charCodeAt(0))));}catch{throw new Error('Invalid account response')}
  const context={network,address,nodeHeightBeforeQuery:status.height,observedAt:new Date().toISOString()};
  if(payload===null)return {...context,exists:false as const,nativeUgnot:null};
  const account=z.object({BaseAccount:z.object({address:z.string(),coins:z.string().max(100),account_number:z.string().optional(),sequence:z.string().optional()})}).safeParse(payload);
  if(!account.success||account.data.BaseAccount.address!==address)throw new Error('Account response mismatch');
  const coin=account.data.BaseAccount.coins;
  if(coin!==''&&!/^(0|[1-9][0-9]{0,18})ugnot$/.test(coin))throw new Error('Unsupported balance format');
  const amount=coin===''?'0':coin.slice(0,-5);
  if(BigInt(amount)>9223372036854775807n)throw new Error('Balance outside supported range');
  return {...context,exists:true as const,nativeUgnot:amount,account:account.data.BaseAccount.account_number,sequence:account.data.BaseAccount.sequence};
}

/**
 * Locate raw transaction bytes and the corresponding result in a node-reported
 * block, even if tx indexing is disabled. This is NOT a light-client proof,
 * signature check, reviewed-message comparison or outcome verification.
 */
export async function observeTransaction(network:Network,height:string,hash:string,fetcher:Fetcher=fetch,timeoutMs=8000) {
  if(!/^[1-9][0-9]{0,18}$/.test(height)||BigInt(height)>9223372036854775807n)throw new Error('Invalid block height');
  let wanted:Uint8Array;
  try {
    if(/^[0-9a-fA-F]{64}$/.test(hash)) wanted=Uint8Array.from(hash.match(/../g)!,x=>parseInt(x,16));
    else {if(!/^[A-Za-z0-9+/]{43}=$/.test(hash))throw new Error();wanted=Uint8Array.from(atob(hash),x=>x.charCodeAt(0))}
    if(wanted.length!==32)throw new Error();
  } catch {throw new Error('Invalid transaction hash')}
  const status=await getStatus(network,fetcher,timeoutMs);
  if(status.catchingUp)throw new Error('RPC node is catching up');
  const params=new URLSearchParams({height});
  const [blockRaw,resultRaw]=await Promise.all([
    readJson(`${endpoints[network]}/block?${params}`,fetcher,AbortSignal.timeout(timeoutMs)),
    readJson(`${endpoints[network]}/block_results?${params}`,fetcher,AbortSignal.timeout(timeoutMs)),
  ]);
  const blockSchema=z.object({result:z.object({block_meta:z.object({block_id:z.object({hash:z.string().nullable()})}),block:z.object({header:z.object({chain_id:z.string(),height:z.string()}),data:z.object({txs:z.array(z.string()).max(5000).nullable()})})})});
  const resultSchema=z.object({result:z.object({height:z.string(),results:z.object({deliver_tx:z.array(z.object({ResponseBase:z.object({Error:z.unknown().refine(x=>x!==undefined)})})).max(5000).nullable()})})});
  const block=blockSchema.safeParse(blockRaw),results=resultSchema.safeParse(resultRaw);
  if(!block.success||!results.success)throw new Error('Invalid block response');
  const b=block.data.result, r=results.data.result;
  if(b.block.header.chain_id!==network||b.block.header.height!==height||r.height!==height)throw new Error('Block network or height mismatch');
  const txs=b.block.data.txs??[], outcomes=r.results.deliver_tx??[];
  if(txs.length!==outcomes.length)throw new Error('Block transaction/result count mismatch');
  let found=-1;
  for(let i=0;i<txs.length;i++){
    let bytes:Uint8Array;
    try{bytes=Uint8Array.from(atob(txs[i]),c=>c.charCodeAt(0))}catch{throw new Error('Invalid block transaction encoding')}
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes as Uint8Array<ArrayBuffer>));
    if(digest.every((value,j)=>value===wanted[j])){if(found!==-1)throw new Error('Duplicate transaction hash in block');found=i}
  }
  if(found===-1)throw new Error('Transaction not found in supplied block');
  return {network,height,hashBase64:btoa(String.fromCharCode(...wanted)),blockHash:b.block_meta.block_id.hash,index:found,
    nodeReportedResult:outcomes[found].ResponseBase.Error===null?'success':'failure',transactionBase64:txs[found],observedAt:new Date().toISOString(),
    limitation:'Node-reported block data only; block and results may be served by different nodes. Inclusion proof, signature, reviewed messages and intended outcome are not verified.'};
}

/** Read a named Gno source file from a realm. The result is untrusted chain data. */
export async function getRealmSource(network: Network, realm: string, filename: string, fetcher: Fetcher = fetch, timeoutMs = 8000): Promise<string> {
  if (!isRealmPath(realm) || !/^[a-zA-Z][a-zA-Z0-9_]{0,63}\.gno$/.test(filename)) throw new Error('Invalid realm source path');
  const params = new URLSearchParams({path: JSON.stringify('vm/qfile'), data: JSON.stringify(btoa(`${realm}/${filename}`))});
  const raw = await readJson(`${endpoints[network]}/abci_query?${params}`, fetcher, AbortSignal.timeout(timeoutMs));
  const parsed = responseSchema.safeParse(raw);
  if (!parsed.success || parsed.data.result.response.ResponseBase.Error != null || !parsed.data.result.response.ResponseBase.Data) throw new Error('Realm source unavailable');
  try { return new TextDecoder('utf-8', {fatal:true}).decode(Uint8Array.from(atob(parsed.data.result.response.ResponseBase.Data), c => c.charCodeAt(0))); }
  catch { throw new Error('Invalid realm source data'); }
}

// No user-controlled expression, path, argument or network.
export async function dokimiCount(fetcher:Fetcher=fetch){
  const expression='gno.land/r/g1v9mz7rtgkvwkw90ey6496h5fk6pj6cgyawkvft/dokimi/v1.Count()';
  const params=new URLSearchParams({path:JSON.stringify('vm/qeval'),data:JSON.stringify(btoa(expression))});
  const raw=await readJson(endpoints['onyx-1']+'/abci_query?'+params,fetcher,AbortSignal.timeout(8000),8192);
  const base=responseSchema.parse(raw).result.response.ResponseBase;
  if(base.Error!=null||!base.Data)throw Error('Dokimi count unavailable');
  const count=/^\((0|[1-9][0-9]{0,8}) int\)$/.exec(atob(base.Data));
  if(!count)throw Error('Unexpected Dokimi response');
  return count[1];
}

/** Locate a transaction by hash through the node's /tx endpoint (height only; the caller must still verify it with observeTransaction). */
export async function findTransactionHeight(network:Network,hash:string,fetcher:Fetcher=fetch,timeoutMs=8000):Promise<string>{
 let hex:string;
 if(/^[0-9a-fA-F]{64}$/.test(hash))hex=hash.toLowerCase();
 else if(/^[A-Za-z0-9+/]{43}=$/.test(hash))hex=[...atob(hash)].map(c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('');
 else throw new Error('Invalid transaction hash');
 const raw=await readJson(`${endpoints[network]}/tx?hash=0x${hex}`,fetcher,AbortSignal.timeout(timeoutMs));
 const r=z.object({result:z.object({height:z.string().regex(/^[1-9][0-9]{0,18}$/)})}).safeParse(raw);
 if(!r.success)throw new Error('Transaction not found by this node');
 return r.data.result.height;
}

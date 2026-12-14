import {parseMarkdown,type Inline} from '@motive-gno/sdk';
/** Renders untrusted realm Markdown from a typed AST: React text nodes only, no HTML, no inline style, links limited to https or same-realm paths. */
const I=({x}:{x:Inline})=>x.t==='text'?<>{x.v}</>:x.t==='strong'?<strong>{x.v}</strong>:x.t==='code'?<code>{x.v}</code>
 :x.external?<a href={x.href} target="_blank" rel="noopener noreferrer nofollow ugc">{x.v} ↗</a>:<span className="mono" title="Same-realm link; open via Inspect">{x.v}</span>;
export function Rich({source}:{source:string}){
 const {blocks,truncated}=parseMarkdown(source);
 return <div className="rich">{blocks.map((b,i)=>b.t==='h'?(b.level===1?<h4 key={i}>{b.inl.map((x,j)=><I key={j} x={x}/>)}</h4>:<h5 key={i}>{b.inl.map((x,j)=><I key={j} x={x}/>)}</h5>)
  :b.t==='p'?<p key={i}>{b.inl.map((x,j)=><I key={j} x={x}/>)}</p>
  :b.t==='ul'?<ul key={i}>{b.items.map((it,k)=><li key={k}>{it.map((x,j)=><I key={j} x={x}/>)}</li>)}</ul>
  :b.t==='pre'?<pre key={i} className="render">{b.v}</pre>:<hr key={i}/>)}{truncated&&<p className="muted">Output truncated for safety.</p>}</div>
}

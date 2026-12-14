/** Safe subset Markdown → typed AST for untrusted realm Render() output. No HTML is ever produced; hosts render the AST as text nodes. */
export type Inline={t:'text';v:string}|{t:'strong';v:string}|{t:'code';v:string}|{t:'link';v:string;href:string;external:boolean};
export type Block={t:'h';level:1|2|3;inl:Inline[]}|{t:'p';inl:Inline[]}|{t:'ul';items:Inline[][]}|{t:'pre';v:string}|{t:'hr'};
const MAX_BLOCKS=400,MAX_LINE=2000;
/** Only https links and same-realm relative links (`/r/...`, `./x`, `:x`) are linkable; every other scheme (javascript:, data:, http:) renders as plain text. */
export function safeHref(raw:string):{href:string;external:boolean}|undefined{
 const h=raw.trim();
 if(/^https:\/\/[^\s<>"'`\\]{1,512}$/.test(h)){try{const u=new URL(h);if(u.protocol==='https:'&&!u.username&&!u.password)return {href:u.href,external:true}}catch{return undefined}}
 if(/^(\/r\/|\.\/|:)[A-Za-z0-9_\-./:?=&%]{0,256}$/.test(h)&&!h.includes('..'))return {href:h,external:false};
 return undefined;
}
export function inline(s:string):Inline[]{
 const out:Inline[]=[];const re=/\*\*([^*\n]{1,200})\*\*|`([^`\n]{1,200})`|\[([^\]\n]{1,200})\]\(([^)\s]{1,600})\)/g;let last=0,m:RegExpExecArray|null;
 while((m=re.exec(s))){
  if(m.index>last)out.push({t:'text',v:s.slice(last,m.index)});
  if(m[1]!==undefined)out.push({t:'strong',v:m[1]});
  else if(m[2]!==undefined)out.push({t:'code',v:m[2]});
  else{const l=safeHref(m[4]!);out.push(l?{t:'link',v:m[3]!,...l}:{t:'text',v:m[3]!})}
  last=re.lastIndex;
 }
 if(last<s.length)out.push({t:'text',v:s.slice(last)});
 return out;
}
export function parseMarkdown(src:string):{blocks:Block[];truncated:boolean}{
 const lines=src.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f‪-‮⁦-⁩]/g,'').split('\n');
 const blocks:Block[]=[];let para:string[]=[],list:Inline[][]=[],fence:string[]|null=null;let truncated=false;
 const flush=()=>{if(para.length){blocks.push({t:'p',inl:inline(para.join(' '))});para=[]}if(list.length){blocks.push({t:'ul',items:list});list=[]}};
 for(const raw of lines){
  if(blocks.length>=MAX_BLOCKS){truncated=true;break}
  const line=raw.length>MAX_LINE?(truncated=true,raw.slice(0,MAX_LINE)):raw;
  if(fence){if(/^```/.test(line)){blocks.push({t:'pre',v:fence.join('\n')});fence=null}else fence.push(line);continue}
  if(/^```/.test(line)){flush();fence=[];continue}
  const h=/^(#{1,6})\s+(.{1,200})$/.exec(line);
  if(h){flush();blocks.push({t:'h',level:Math.min(3,h[1]!.length) as 1|2|3,inl:inline(h[2]!)});continue}
  if(/^(---+|\*\*\*+)\s*$/.test(line)){flush();blocks.push({t:'hr'});continue}
  const li=/^\s{0,3}[-*]\s+(.*)$/.exec(line);
  if(li){if(para.length){blocks.push({t:'p',inl:inline(para.join(' '))});para=[]}list.push(inline(li[1]!));continue}
  if(!line.trim()){flush();continue}
  if(list.length){blocks.push({t:'ul',items:list});list=[]}
  para.push(line);
 }
 if(fence)blocks.push({t:'pre',v:fence.join('\n')});
 flush();
 return {blocks,truncated};
}

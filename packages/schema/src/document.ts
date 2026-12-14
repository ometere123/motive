// Reject ambiguous keys before downstream schema validation. JSON.parse checks
// grammar. The scanner only needs to distinguish delimiters outside strings.
export function parseDocument(text:string,maxBytes=32768):unknown {
 if(new TextEncoder().encode(text).length>maxBytes)throw Error('Document too large');
 const result:unknown=JSON.parse(text);
 const stack:Set<string>[]=[];
 for(let i=0;i<text.length;i++){
   const c=text[i];
   if(c==='{'||c==='['){
     if(stack.length===12)throw Error('Document too deep');
     stack.push(new Set());
   }else if(c==='}'||c===']')stack.pop();
   else if(c==='"'){
     const start=i;
     while(text[++i]!=='"')if(text[i]==='\\')i++;
     let next=i+1;
     while(next<text.length&&/\s/.test(text[next]))next++;
     if(text[next]!==':')continue;
     const key=JSON.parse(text.slice(start,i+1));
     const keys=stack[stack.length-1];
     if(keys.has(key)||['__proto__','constructor','prototype'].includes(key))throw Error('Duplicate or unsafe field');
     keys.add(key);
   }
 }
 return result;
}

import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {typedValue,interfaces} from './interface.ts';
it('derives the Dokimi register form without accepting arbitrary runtime arguments',()=>{
 const raw=JSON.parse(readFileSync('evidence/onyx-cli-dokimi-inspect.json','utf8'));
 const register=interfaces(raw.functions).find(f=>f.name==='Register')!;
 expect(register.manual).toBe(true);
 expect(register.fields.map(f=>f.Name)).toEqual(['title','hypothesis','metric','control','variant','direction','target','minSample']);
 expect(interfaces([{FuncName:'<svg>'}])).toEqual([]);
 expect(interfaces([{FuncName:'Other',Params:[{Name:'a',Type:'[]byte'}]}])[0].manual).toBe(false);
});
it('bounds signed and unsigned values without floating point coercion',()=>{
 for(const [type,value] of [['int8','128'],['uint8','-1'],['int','1e5'],['bool','0'],['address','g1bad'],['uint64','18446744073709551616']])expect(typedValue(type,value)).toBe(false);
 expect(typedValue('uint64','18446744073709551615')).toBe(true);
 expect(typedValue('int8','-128')).toBe(true);
});

import {parseDocument} from '@motive-gno/schema';
it('rejects ambiguous, oversized or deeply nested manifest and review files',()=>{
 for(const s of ['{"a":1,"a":2}','{"app":{"id":1,"\\u0069d":2}}','{"__proto__":{}}','['.repeat(13)+']'.repeat(13),JSON.stringify('é'.repeat(16384))])expect(()=>parseDocument(s)).toThrow();
 const good=[{id:'text "hi" : [ {'},{id:'text'}];
 expect(parseDocument(JSON.stringify(good))).toEqual(good);
});

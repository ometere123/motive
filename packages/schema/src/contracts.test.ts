import { describe, expect, it } from 'vitest';
import { validateManifest, resolveManifest, matchReviewedCalls, type ReviewedCall } from './contracts.js';
const manifest = {schemaVersion: 1, id:'example', version:1, name:'Example', network:'onyx-1', realm:'gno.land/r/demo/counter', publisher:'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5', components:[{type:'action',label:'Increment',adapterId:'increment'}]};
describe('untrusted manifest', () => {
  it('does not authorize an adapter merely because it is published', () => {
    const result = validateManifest(manifest); expect(result.success).toBe(true);
    if (result.success) {
      expect(resolveManifest(result.data,new Set(),new Set(['increment']))[0].available).toBe(false);
      expect(resolveManifest(result.data,new Set(),new Set(['onyx-1:gno.land/r/demo/counter:increment']))[0].available).toBe(true);
      expect(resolveManifest({...result.data, network:'gnoland-1'},new Set(),new Set(['onyx-1:gno.land/r/demo/counter:increment']))[0].available).toBe(false);
    }
  });
  it('rejects unrecognized fields, executable content, and unbounded views', () => {
    expect(validateManifest({...manifest, script:'alert(1)'}).success).toBe(false);
    expect(validateManifest({...manifest, components:[{type:'iframe',src:'https://example.com'}]}).success).toBe(false);
    expect(validateManifest({...manifest, components:Array(33).fill({type:'text',text:'x'})}).success).toBe(false);
    expect(validateManifest({...manifest, realm:'https://example.com'}).success).toBe(false);
  });
});
describe('review comparison', () => {
  const start: ReviewedCall = {type:'/vm.m_call',caller:'g1example',pkgPath:'gno.land/r/example/guard',func:'Start',args:['0'],send:'',maxDeposit:''};
  const end: ReviewedCall = {...start,func:'End',args:['1']};
  it('requires exact order and every reviewed field', () => {
    expect(matchReviewedCalls([start,end],[start,end])).toBe(true);
    expect(matchReviewedCalls([start,end],[end,start])).toBe(false);
    expect(matchReviewedCalls([start,end],[start,{...end,send:'1ugnot'}])).toBe(false);
    expect(matchReviewedCalls([start,end],[start])).toBe(false);
    expect(matchReviewedCalls([],[])).toBe(false);
  });
});

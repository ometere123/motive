import {describe,expect,it} from 'vitest';
import {parseMarkdown,safeHref} from './markdown.ts';
const flat=(s:string)=>JSON.stringify(parseMarkdown(s));
describe('safe markdown',()=>{
 it('renders headings, lists, code, bold and https links',()=>{
  const {blocks}=parseMarkdown('# Title\n\nHello **world** and `x`.\n\n- a\n- [site](https://example.com/p)\n\n```\ncode <b>\n```');
  expect(blocks.map(b=>b.t)).toEqual(['h','p','ul','pre']);
 });
 it('never emits HTML: tags stay literal text',()=>{
  const j=flat('<script>alert(1)</script><img src=x onerror=alert(1)>\n<iframe src="javascript:alert(1)"></iframe>');
  expect(j).toContain('<script>');expect(j).not.toMatch(/"t":"(html|script|img)"/);
 });
 it('refuses dangerous link schemes',()=>{
  for(const bad of ['javascript:alert(1)','JaVaScRiPt:alert(1)','data:text/html,x','http://insecure.example','vbscript:x','//evil.example','https://user:pw@evil.example/','https://a b.example','/r/../../etc','\\\\evil','https://x.example/"onmouseover="x'])expect(safeHref(bad)).toBeUndefined();
  const j=flat('[click](javascript:alert(1))');expect(j).not.toContain('"t":"link"');
 });
 it('allows https and same-realm relative links only',()=>{
  expect(safeHref('https://gno.land/r/x')).toEqual({href:'https://gno.land/r/x',external:true});expect(safeHref('/r/g1abc/x:y')?.external).toBe(false);
 });
 it('strips control and bidi override characters',()=>{
  const j=flat('safe‮evil\u0000text');expect(j).not.toMatch(/‮|\u0000/);
 });
 it('bounds output size for huge hostile input',()=>{
  const r=parseMarkdown('a\n\n'.repeat(100000));expect(r.blocks.length).toBeLessThanOrEqual(400);expect(r.truncated).toBe(true);
  const t=Date.now();parseMarkdown('['.repeat(50000)+'*'.repeat(50000)+'`'.repeat(50000));expect(Date.now()-t).toBeLessThan(2000);
 });
 it('css/style injection is inert text',()=>{expect(flat('<style>body{display:none}</style> [x](https://a.example)')).not.toContain('"t":"style"')});
});

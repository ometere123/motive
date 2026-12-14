import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {Rich} from './Rich';
const html=(s:string)=>renderToStaticMarkup(<Rich source={s}/>);
describe('Rich renderer output (adversarial)',()=>{
 it('escapes injected tags and attributes',()=>{
  const h=html('<script>alert(1)</script> <img src=x onerror=alert(1)> **<b>x</b>**');
  expect(h).not.toMatch(/<script|<img|<b>/);expect(h).toContain('&lt;script&gt;');
 });
 it('never produces a javascript:/data: href',()=>{
  const h=html('[a](javascript:alert(1)) [b](data:text/html,x) [c](https://ok.example/p) [d](http://no.example)');
  expect(h).not.toMatch(/href="(javascript|data|http:)/i);expect(h).toContain('href="https://ok.example/p"');expect(h).toContain('rel="noopener noreferrer nofollow ugc"');
 });
 it('emits no style, event handler or iframe',()=>{
  const h=html('<style>*{display:none}</style><iframe src=//e></iframe> [x](https://a.example/" onmouseover="alert(1))');
  expect(h).not.toMatch(/<(?!\/?(div|p|a|h4|h5|ul|li|strong|code|pre|hr|span|br)\b)[a-z]/i);
  expect([...h.matchAll(/<[a-z0-9]+\s([^>]*)>/gi)].every(m=>/^((class|href|target|rel|title)="[^"<>]*"\s?)+$/.test(m[1]!))).toBe(true);
 });
});

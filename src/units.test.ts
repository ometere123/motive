import {describe,it,expect} from 'vitest';
import {fmtGnot,exact,hint} from './units';
describe('units',()=>{
 it('formats GNOT',()=>{expect(fmtGnot('1000000')).toBe('1 GNOT');expect(fmtGnot('1500')).toBe('0.0015 GNOT');expect(fmtGnot('1234567890','WUGNOT')).toBe('1,234.56789 WUGNOT');expect(fmtGnot('x')).toBe('x')});
 it('exact and hint',()=>{expect(exact('1000000')).toBe('1,000,000 ugnot');expect(hint('2000000')).toBe('= 2 GNOT');expect(hint('-1')).toBe('');expect(hint('')).toBe('')});
 it('exhaustive boundaries, no floating point',()=>{
  expect(fmtGnot('0')).toBe('0 GNOT');expect(fmtGnot('1')).toBe('0.000001 GNOT');expect(fmtGnot('999999')).toBe('0.999999 GNOT');
  expect(fmtGnot('1000001')).toBe('1.000001 GNOT');expect(fmtGnot('9007199254740993')).toBe('9,007,199,254.740993 GNOT');
  expect(fmtGnot('18446744073709551615')).toBe('18,446,744,073,709.551615 GNOT');
  expect(fmtGnot(123456789n,'WUGNOT')).toBe('123.456789 WUGNOT');expect(fmtGnot('0.5')).toBe('0.5');expect(fmtGnot('')).toBe('0 GNOT');
  expect(hint('9223372036854775807')).toBe('= 9,223,372,036,854.775807 GNOT');expect(hint('0')).toBe('= 0 GNOT');expect(hint('01')).toBe('');expect(hint('1.5')).toBe('');expect(hint('1e6')).toBe('');expect(hint(' 5')).toBe('');
  expect(exact('18446744073709551615')).toBe('18,446,744,073,709,551,615 ugnot');
 });
});

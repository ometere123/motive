import {describe,it,expect} from 'vitest';
import {fmtGnot,exact,hint} from './units';
describe('units',()=>{
 it('formats GNOT',()=>{expect(fmtGnot('1000000')).toBe('1 GNOT');expect(fmtGnot('1500')).toBe('0.0015 GNOT');expect(fmtGnot('1234567890','WUGNOT')).toBe('1,234.56789 WUGNOT');expect(fmtGnot('x')).toBe('x')});
 it('exact and hint',()=>{expect(exact('1000000')).toBe('1,000,000 ugnot');expect(hint('2000000')).toBe('= 2 GNOT');expect(hint('-1')).toBe('');expect(hint('')).toBe('')});
});

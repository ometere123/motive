/** Human units. 1 GNOT = 1,000,000 ugnot; WUGNOT is minted 1:1 in the same base unit. Exact base units stay available in technical details. */
export function fmtGnot(ugnot: string | bigint, unit: 'GNOT' | 'WUGNOT' = 'GNOT'): string {
  let v: bigint; try { v = BigInt(ugnot); } catch { return String(ugnot); }
  const whole = v / 1_000_000n, frac = (v % 1_000_000n).toString().padStart(6, '0').replace(/0+$/, '');
  return `${whole.toLocaleString('en-US')}${frac ? '.' + frac : ''} ${unit}`;
}
export const exact = (ugnot: string) => `${BigInt(ugnot).toLocaleString('en-US')} ugnot`;
/** Live hint for a base-unit input field. */
export function hint(v: string): string { return /^(0|[1-9][0-9]{0,18})$/.test(v) ? `= ${fmtGnot(v)}` : ''; }

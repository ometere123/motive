import { bech32 } from '@scure/base';

/** Validates address encoding only. It does not prove control of an address. */
export function isGnoAddress(value: unknown): value is string {
  if(typeof value !== 'string' || value !== value.toLowerCase() || value.length !== 40) return false;
  try {const {prefix, words}=bech32.decode(value); return prefix==='g' && bech32.fromWords(words).length===20}
  catch{return false}
}

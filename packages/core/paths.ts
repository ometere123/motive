/** Conservative realm-path syntax for public reads, not a claim that a realm exists. */
export function isRealmPath(value: unknown): value is string {
  if(typeof value !== 'string' || value.length > 256 || !value.startsWith('gno.land/r/')) return false;
  const segments=value.slice('gno.land/r/'.length).split('/');
  return segments.length>=1 && segments.length<=9 && segments.every(x=>x!=='.' && x!=='..' && /^[a-z0-9_][a-z0-9_.-]*$/.test(x));
}

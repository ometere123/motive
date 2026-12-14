// Historical evidence may be read. New public transactions require a reviewed
// canonical deployment established after the owner's identity reset.
export const releaseIdentity = Object.freeze({
  status: 'AWAITING_RECOVERABLE_SIGNER',
  canonicalAddress: null,
  historicalAddress: 'g19aucf2f4dxr3fzd5mypppdecyld9gnql8n0z3y',
  aggregateOnyxBudgetUgnot: '30000000',
  historicalObservedDebitUgnot: '1227800',
  remainingOnyxBudgetUgnot: '28772200',
});
export function requireCanonicalDeployment():void {
  throw Error('New deployment identity pending. The previous deployment is historical. Public transaction preparation is paused until encrypted signing and owner recovery are established.');
}

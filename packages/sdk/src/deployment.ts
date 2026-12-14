import { isGnoAddress } from '@motive-gno/schema';

/** Derives candidate address-namespace paths. It proves neither ownership nor activation. */
export function deploymentPaths(owner: unknown) {
 if(!isGnoAddress(owner)) throw new Error('Invalid Gno address checksum');
 return {owner,guard:`gno.land/r/${owner}/motive/outcomes/v1`,dokimiGuard:`gno.land/r/${owner}/motive/dokimioutcomes/v1`,registry:`gno.land/r/${owner}/motive/registry/v1`} as const;
}

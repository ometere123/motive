import {z} from 'zod';
import {isGnoAddress} from '@motive-gno/schema';
import {deploymentPaths} from './deployment.ts';

/** Address of the retired first deployment. It may appear in historical evidence and local fixtures only. */
export const historicalAddress = 'g19aucf2f4dxr3fzd5mypppdecyld9gnql8n0z3y';
/** Aggregate testnet authorization carries over across address changes (ugnot, base-10 strings). */
export const budgetUgnot = Object.freeze({aggregateAuthorized: '30000000', historicalObservedDebit: '1227800', remainingUpperBound: '28772200'});

const digest = z.string().regex(/^[a-f0-9]{64}$/);
const configSchema = z.object({
  schemaVersion: z.literal(1),
  status: z.enum(['AWAITING_RECOVERABLE_SIGNER', 'ACTIVE']),
  network: z.enum(['onyx-1', 'gnoland-1']),
  canonicalAddress: z.string().nullable(),
  packages: z.object({outcomes: digest, dokimiOutcomes: digest, registry: digest}).strict().partial().default({}),
  mainnetAuthorized: z.boolean().default(false),
}).passthrough();

export type Deployment = Readonly<{
  network: 'onyx-1' | 'gnoland-1';
  owner: string;
  paths: ReturnType<typeof deploymentPaths>;
  sourceDigests: Readonly<{outcomes?: string; dokimiOutcomes?: string; registry?: string}>;
}>;

/**
 * Validates public deployment metadata and fails closed. An inactive, historical,
 * wrongly-networked or unauthorized-mainnet configuration never yields a Deployment.
 * It does not prove activation on chain; callers must still verify source digests.
 */
export function loadDeployment(config: unknown, expectedNetwork: 'onyx-1' | 'gnoland-1'): Deployment {
  const parsed = configSchema.safeParse(config);
  if (!parsed.success) throw new Error('Deployment configuration is malformed');
  const c = parsed.data;
  if (c.status !== 'ACTIVE' || c.canonicalAddress === null) throw new Error('No active deployment is configured; public transaction preparation is closed');
  if (!isGnoAddress(c.canonicalAddress)) throw new Error('Invalid canonical address');
  if (c.canonicalAddress === historicalAddress) throw new Error('The historical deployment address cannot be used');
  if (c.network !== expectedNetwork) throw new Error('Deployment network mismatch');
  if (c.network === 'gnoland-1' && !c.mainnetAuthorized) throw new Error('Mainnet use is not authorized');
  return Object.freeze({network: c.network, owner: c.canonicalAddress, paths: deploymentPaths(c.canonicalAddress), sourceDigests: Object.freeze({...c.packages})});
}

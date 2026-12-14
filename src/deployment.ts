import config from '../deployment/canonical.json';
import {loadDeployment, type Deployment, type Network} from '@motive-gno/sdk';
/** Public deployment metadata, validated fail-closed. Null until an active deployment is configured. */
export function activeDeployment(network: Network): Deployment | null {
  try { return loadDeployment(config, network); } catch { return null; }
}
export function requireDeployment(network: Network): Deployment {
  const d = activeDeployment(network);
  if (!d) throw new Error('No active MOTIVE deployment is configured for ' + network + '. Public transaction preparation is closed.');
  return d;
}

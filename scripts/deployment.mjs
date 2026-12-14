// Loads public deployment metadata and fails closed (throws) until an active release is configured.
import {readFileSync} from 'node:fs';
import {loadDeployment} from '@motive-gno/sdk';
export const deployment=(network='onyx-1')=>loadDeployment(JSON.parse(readFileSync(new URL('../deployment/canonical.json',import.meta.url),'utf8')),network);
// Local test fixture identity. Not deployed, funded or controlled by anyone; never a release identity.
export const fixtureOwner='g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5';

import { z } from 'zod';
import { isGnoAddress } from './address.ts';
import { isRealmPath } from './paths.ts';

// An integration manifest is presentation metadata, never authority to call a realm.
// This is a deliberately small first version, not a complete mini-app runtime.
const id = z.string().regex(/^[a-z][a-z0-9-]{0,63}$/);
const realm = z.string().refine(isRealmPath, 'Invalid realm path');
const label = z.string().min(1).max(120);
const component = z.discriminatedUnion('type', [
  z.object({type: z.literal('text'), text: z.string().min(1).max(2000)}).strict(),
  z.object({type: z.literal('read'), label, readId: id}).strict(),
  z.object({type: z.literal('action'), label, adapterId: id}).strict(),
]);
export const manifestSchema = z.object({
  schemaVersion: z.literal(1), id, version: z.number().int().positive(), name: label,
  network: z.enum(['onyx-1','gnoland-1']), realm,
  publisher: z.string().refine(isGnoAddress, 'Invalid Gno address checksum'),
  components: z.array(component).min(1).max(32),
}).strict();
export type Manifest = z.infer<typeof manifestSchema>;
export function validateManifest(input: unknown) { return manifestSchema.safeParse(input); }

// Lookup only pre-reviewed host-owned bindings. Publication cannot add authority.
export function resolveManifest(manifest: Manifest, reads: ReadonlySet<string>, actions: ReadonlySet<string>) {
  return manifest.components.map(component => ({
    component,
    available: component.type === 'text' || (component.type === 'read' ? reads.has(`${manifest.network}:${manifest.realm}:${component.readId}`) : actions.has(`${manifest.network}:${manifest.realm}:${component.adapterId}`)),
  }));
}

export type ReviewedCall = Readonly<{type: '/vm.m_call'; caller: string; pkgPath: string; func: string; args: readonly string[]; send: string; maxDeposit: string}>;
// This comparison does not fetch a chain transaction, authenticate a node, validate a
// signature, or establish commit. Those remain explicit prerequisites for receipts.
export function matchReviewedCalls(expected: readonly ReviewedCall[], actual: readonly ReviewedCall[]): boolean {
  if (!expected.length || expected.length !== actual.length) return false;
  return expected.every((a, i) => {
    const b = actual[i];
    return a.type === b.type && a.caller === b.caller && a.pkgPath === b.pkgPath &&
      a.func === b.func && a.send === b.send && a.maxDeposit === b.maxDeposit &&
      a.args.length === b.args.length && a.args.every ( (arg, j) => arg === b.args[j]);
  });
}

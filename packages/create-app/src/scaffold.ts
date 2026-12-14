import {mkdir, writeFile, readdir} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {isGnoAddress, isRealmPath, validateManifest, validateRecipe} from '@motive-gno/schema';

export type ScaffoldOptions = {dir: string; id: string; name?: string; publisher: string; realm: string; network?: 'onyx-1' | 'gnoland-1'};
export const SDK_RANGE = '^0.1.0';

/** Pure: returns file path -> contents. Validates every generated JSON file with the real schemas. */
export function files(o: ScaffoldOptions): Record<string, string> {
  if (!/^[a-z][a-z0-9-]{0,63}$/.test(o.id)) throw new Error('App id must be lowercase letters, digits and hyphens, starting with a letter');
  if (!isGnoAddress(o.publisher)) throw new Error('Publisher must be a valid Gno address (g1...)');
  if (!isRealmPath(o.realm)) throw new Error('Realm must be a gno.land/r/... path');
  const network = o.network ?? 'onyx-1';
  if (!['onyx-1', 'gnoland-1'].includes(network)) throw new Error('Unsupported network');
  const name = (o.name ?? o.id).trim();
  if (!name || name.length > 120) throw new Error('Name must be 1-120 characters');
  const manifest = {schemaVersion: 1, id: o.id, version: 1, name, network, realm: o.realm, publisher: o.publisher,
    components: [{type: 'text', text: `${name} on ${network}. Edit manifest.json, then run npm run check.`}, {type: 'read', label: 'Open realm', readId: 'realm-render'}]};
  const recipe = {schemaVersion: 1, id: `${o.id}-recipe`, version: 1, title: `${name} recipe`, author: o.publisher, networks: [network],
    parameters: [{id: 'recipient', type: 'address', required: true}],
    steps: [{id: 'step-one', adapterId: 'native-send', bindings: [{input: 'to', parameter: 'recipient'}]}],
    conditions: [{id: 'final-balance', adapterId: 'native-balance-exact', bindings: [{input: 'account', parameter: 'recipient'}]}]};
  const m = validateManifest(manifest), r = validateRecipe(recipe);
  if (!m.success || !r.success) throw new Error('Generated files failed schema validation');
  const pkg = {name: o.id, version: '0.1.0', private: true, type: 'module', description: `${name}: a MOTIVE-compatible mini-app`,
    scripts: {validate: 'motive validate --kind manifest --file manifest.json && motive validate --kind recipe --file recipe.json', check: 'node check.mjs'},
    devDependencies: {'@motive-gno/cli': SDK_RANGE}, dependencies: {'@motive-gno/sdk': SDK_RANGE}};
  const check = `// Validates the manifest with the same engine MOTIVE uses and prints the digest the registry would store.
import {readFileSync} from 'node:fs';
import {parseDocument, manifestSchema, manifestDigest} from '@motive-gno/sdk';
const manifest = manifestSchema.parse(parseDocument(readFileSync(new URL('./manifest.json', import.meta.url), 'utf8')));
console.log('manifest valid:', manifest.id, 'v' + manifest.version, manifest.network);
console.log('sha256:', await manifestDigest(manifest));
console.log('Validation checks structure only. Publishing and wallet signing happen in MOTIVE after review.');
`;
  return {
    'manifest.json': JSON.stringify(manifest, null, 2) + '\n',
    'recipe.json': JSON.stringify(recipe, null, 2) + '\n',
    'package.json': JSON.stringify(pkg, null, 2) + '\n',
    'check.mjs': check,
    '.gitignore': 'node_modules/\n.env\n*.signed.json\n',
    'README.md': `# ${name}

A MOTIVE-compatible mini-app scaffold.

\`\`\`sh
npm install
npm run validate   # schema check through @motive-gno/cli
npm run check      # same engine as the MOTIVE host, prints the registry digest
\`\`\`

- \`manifest.json\` is presentation metadata. It grants **no** authority: the host supplies wallet, recipients, fees and review.
- \`recipe.json\` is a sample versioned recipe. Adapter IDs are host-owned; unknown adapters are unavailable.
- Never put keys, seed phrases or tokens in this project.
`,
  };
}

export async function scaffold(o: ScaffoldOptions): Promise<string[]> {
  const out = files(o);
  const dir = resolve(o.dir);
  await mkdir(dir, {recursive: true});
  if ((await readdir(dir)).length) throw new Error('Target directory is not empty');
  for (const [name, text] of Object.entries(out)) await writeFile(join(dir, name), text, {flag: 'wx'});
  return Object.keys(out);
}

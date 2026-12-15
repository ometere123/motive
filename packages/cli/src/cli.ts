import {readFile, stat, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {
  parseDocument, validateManifest, validateRecipe, compareDecodedTransaction, composePlan, verifyAgainstPlan, loadDeployment,
  getStatus, getRealmFunctions, discoverRealms, getNativeAccount, observeTransaction, getRealmSource, registryPage, importRecipe, encodeHandoff, type Network,
} from '@motive-gno/sdk';

export const usage = `motive <command> [options]
  doctor --network <onyx-1|gnoland-1>
  discover --network <n> --out <file>
  inspect <realm> --network <n>
  source <realm> --network <n> --file <name.gno>
  account --network <n> --address <g1...>
  observe --network <n> --height <h> --hash <hash> --out <file>
  validate --kind <manifest|recipe> --file <file>
  plan --file <plan-input.json> [--out <file>]
  verify --plan <plan.json> --decoded <decoded-tx.json> --observation <observation.json>
  compare-decoded --expected <file> --actual <file> --signer <g1...>
  deployment --file <canonical.json> --network <n>
  registry --file <canonical.json> [--start <n>]   list registry apps (digest- and publisher-verified)
  recipe --file <recipe.json> --signer <g1...> --params <values.json>   build the same unsigned intent/handoff the app builds
review/execute are the only commands that can sign (see below). Everything else is read-only.
  review --deployment <canonical.json> --intent <intent.json> --out <review.json>   fresh Onyx review (nothing is signed)
  recover --deployment <canonical.json> --review <review.json> --approve <sha256> --recovery <file>   resolve an ambiguous broadcast (never signs)
  reconcile --deployment <canonical.json> --review <review.json> --approve <sha256> --hash <tx hash>
  execute --deployment <canonical.json> --review <review.json> --approve <review sha256> --key <gnokey key name> [--home <keyring dir>] [--password-env <ENV_VAR_NAME>] [--out <receipt.json>]
Signing is delegated to your own gnokey keyring and key name; MOTIVE never stores keys. Onyx testnet only.`;

export type IO = {out: (s: string) => void; err: (s: string) => void};
const spec: Record<string, {flags: string[]; positional?: boolean; network?: boolean}> = {
  doctor: {flags: ['--network'], network: true},
  discover: {flags: ['--network', '--out'], network: true},
  inspect: {flags: ['--network'], positional: true, network: true},
  source: {flags: ['--network', '--file'], positional: true, network: true},
  account: {flags: ['--network', '--address'], network: true},
  observe: {flags: ['--network', '--height', '--hash', '--out'], network: true},
  validate: {flags: ['--kind', '--file']},
  plan: {flags: ['--file', '--out']},
  verify: {flags: ['--plan', '--decoded', '--observation']},
  'compare-decoded': {flags: ['--expected', '--actual', '--signer']},
  deployment: {flags: ['--file', '--network'], network: true},
  registry: {flags: ['--file', '--start', '--recipe', '--version', '--out']},
  recipe: {flags: ['--file', '--signer', '--params']},
  review: {flags: ['--deployment', '--intent', '--out']},
  recover: {flags: ['--deployment', '--review', '--approve', '--recovery', '--out']},
  reconcile: {flags: ['--deployment', '--review', '--approve', '--hash', '--out']},
  execute: {flags: ['--deployment', '--review', '--approve', '--key', '--home', '--password-env', '--out']},
};
async function readBounded(path: string, max = 1_048_576): Promise<string> {
  const meta = await stat(path);
  if (!meta.isFile() || meta.size > max) throw new Error('Invalid or oversized input file');
  return readFile(path, 'utf8');
}
const readJson = async (path: string) => JSON.parse(await readBounded(path));

/** Returns the process exit code. All failures are reported as one-line messages. */
export async function run(argv: string[], io: IO = {out: console.log, err: console.error}): Promise<number> {
  try {
    const args = [...argv];
    const command = args.shift();
    const s = command ? spec[command] : undefined;
    if (!command || !s) { io.err(usage); return command === '--help' || command === 'help' || !command ? 0 : 1; }
    let positional: string | undefined;
    if (s.positional) positional = args.shift();
    const o: Record<string, string> = {};
    while (args.length) {
      const key = args.shift(), val = args.shift();
      if (!key?.startsWith('--') || !val || key in o || !s.flags.includes(key)) throw new Error(usage);
      o[key] = val;
    }
    const network = o['--network'] as Network;
    if (s.network && !['onyx-1', 'gnoland-1'].includes(network)) throw new Error(usage);
    const need = (...k: string[]) => { for (const f of k) if (!o[f]) throw new Error(usage); };
    const json = (v: unknown) => io.out(JSON.stringify(v, null, 2));
    switch (command) {
      case 'validate': {
        need('--kind', '--file');
        if (!['manifest', 'recipe'].includes(o['--kind'])) throw new Error(usage);
        const value = parseDocument(await readBounded(o['--file'], 32768));
        const r = o['--kind'] === 'manifest' ? validateManifest(value) : validateRecipe(value);
        if (!r.success) throw new Error('Invalid schema: ' + r.error.issues.map(x => x.message).join('; '));
        io.out('Schema valid; publisher, adapters, state and execution are not verified.'); return 0;
      }
      case 'compare-decoded': {
        need('--expected', '--actual', '--signer');
        const r = compareDecodedTransaction(await readJson(o['--expected']), await readJson(o['--actual']), o['--signer']);
        json(r); return r.matches ? 0 : 1;
      }
      case 'plan': {
        need('--file');
        const plan = await composePlan(await readJson(o['--file']));
        const text = JSON.stringify(plan, null, 2) + '\n';
        if (o['--out']) { await writeFile(o['--out'], text, {flag: 'wx'}); io.out(`Wrote plan ${plan.digest}`); }
        else io.out(text.trimEnd());
        io.err('Unsigned plan. Enforcement depends on the guard realm; sign only in a wallet after review.'); return 0;
      }
      case 'verify': {
        need('--plan', '--decoded', '--observation');
        const v = await verifyAgainstPlan(await readJson(o['--plan']), await readJson(o['--decoded']), await readJson(o['--observation']));
        json(v); return v.verdict === 'confirmed' ? 0 : 1;
      }
      case 'deployment': {
        need('--file');
        const d = loadDeployment(await readJson(o['--file']), network);
        json({network: d.network, owner: d.owner, paths: d.paths, sourceDigests: d.sourceDigests, scope: 'public configuration check; activation on chain is not verified'}); return 0;
      }
      case 'review': {
        need('--deployment', '--intent', '--out');
        const {makeReview} = await import('./execute.js');
        const r = await makeReview(await readJson(o['--intent']), await readJson(o['--deployment']));
        await writeFile(o['--out'], JSON.stringify(r, null, 2)); json({reviewSha256: r.sha256, maxCost: r.maxCost, sequence: r.sequence, messages: r.tx.msg.length, next: 'Read the review file, then run execute with --approve <sha256>. Nothing was signed.'}); return 0;
      }
      case 'recover': {
        need('--deployment', '--review', '--approve', '--recovery');
        const {recover} = await import('./execute.js');
        const r = await recover({recovery: await readJson(o['--recovery']), review: await readJson(o['--review']), deployment: await readJson(o['--deployment']), approve: o['--approve']});
        if (o['--out']) await writeFile(o['--out'], JSON.stringify(r, null, 2));
        json(r); return r.status === 'confirmed' ? 0 : 3;
      }
      case 'reconcile': {
        need('--deployment', '--review', '--approve', '--hash');
        const {reconcileByHash} = await import('./execute.js');
        const r = await reconcileByHash({review: await readJson(o['--review']), deployment: await readJson(o['--deployment']), approve: o['--approve'], hash: o['--hash']});
        if (o['--out']) await writeFile(o['--out'], JSON.stringify(r, null, 2));
        json(r); return r.status === 'confirmed' ? 0 : 3;
      }
      case 'execute': {
        need('--deployment', '--review', '--approve', '--key');
        const {execute} = await import('./execute.js');
        const r = await execute({review: await readJson(o['--review']), deployment: await readJson(o['--deployment']), approve: o['--approve'], key: o['--key'], home: o['--home'], passwordFromStdin: o['--password-env'] ? (process.env[o['--password-env']] ?? (() => { throw new Error('Named password variable is not set'); })()) : undefined});
        if (o['--out']) await writeFile(o['--out'], JSON.stringify(r, null, 2));
        json(r); return r.status === 'confirmed' ? 0 : 3;
      }
      case 'recipe': {
        need('--file', '--signer', '--params');
        const plan = importRecipe(await readBounded(o['--file'], 65536));
        if (!plan.ok) throw new Error(plan.reason);
        const r = plan.intent(await readJson(o['--params']), o['--signer']);
        if (!r.ok) throw new Error(r.reason);
        const h = r.handoff;
        json({title: plan.title, handoff: h, intent: {network: 'onyx-1', signer: h.signer, wrap: h.wrap, ...(h.recipient ? {payment: {recipient: h.recipient, amount: h.amount}} : {}), ...(h.reserve ? {reserve: h.reserve} : {}), ...(h.team ? {team: h.team} : {})}, link: encodeHandoff(r.handoff, 'https://motive.invalid'), scope: 'unsigned intent only; review and signing happen in the app and your wallet'}); return 0;
      }
      case 'registry': {
        need('--file');
        const d = loadDeployment(await readJson(o['--file']), 'onyx-1');
        const start = Number(o['--start'] ?? '0');
        if (!Number.isInteger(start) || start < 0 || start > 100000) throw new Error('Invalid --start');
        if (o['--recipe']) {
          const {registryHistory} = await import('@motive-gno/sdk');
          const want = Number(o['--version'] ?? '1');
          for (let at = 0; at < 200; at += 5) {
            const h = await registryHistory(at, d);
            const row = h.rows.find(r => r.kind === 'recipe' && r.id === o['--recipe'] && r.version === want && r.valid && r.recipe);
            if (row?.deprecated) throw new Error('That recipe version is deprecated');
            if (row?.recipe) { if (o['--out']) await writeFile(o['--out'], JSON.stringify(row.recipe, null, 2)); json({recipe: row.recipe, publisher: row.publisher, version: row.version, scope: 'version-pinned registry recipe; digest and publisher verified'}); return 0; }
            if (at + 5 >= h.total) break;
          }
          throw new Error('Recipe version not found in the registry');
        }
        const page = await registryPage(start, d);
        json({network: 'onyx-1', registry: d.paths.registry, start, total: page.total, apps: page.apps, scope: 'entries whose digest, publisher identity and schema were verified; publication does not grant execution authority'}); return 0;
      }
      case 'doctor': json({...(await getStatus(network)), scope: 'public status observation; not a state proof'}); return 0;
      case 'account': need('--address'); json(await getNativeAccount(network, o['--address'])); return 0;
      case 'inspect': {
        if (!positional) throw new Error(usage);
        const st = await getStatus(network); if (st.catchingUp) throw new Error('RPC node is catching up');
        json({network, realm: positional, nodeHeightBeforeQuery: st.height, functions: await getRealmFunctions(network, positional), scope: 'read observation; writes not authorized'}); return 0;
      }
      case 'source': {
        need('--file'); if (!positional) throw new Error(usage);
        const st = await getStatus(network); if (st.catchingUp) throw new Error('RPC node is catching up');
        const text = await getRealmSource(network, positional, o['--file']);
        json({network, realm: positional, file: o['--file'], nodeHeightBeforeQuery: st.height, sha256: createHash('sha256').update(text, 'utf8').digest('hex'), scope: 'node observation; not a state proof'}); return 0;
      }
      case 'discover': {
        need('--out');
        const r = await discoverRealms(network);
        await writeFile(o['--out'], JSON.stringify({...r, scope: 'bounded observed paths; presence does not establish active applications'}, null, 2) + '\n', {flag: 'wx'});
        io.out(`Wrote ${r.paths.length} observed paths to ${o['--out']}${r.mayBeIncomplete ? ' (may be incomplete)' : ''}`); return 0;
      }
      case 'observe': {
        need('--height', '--hash', '--out');
        const ob = await observeTransaction(network, o['--height'], o['--hash']);
        await writeFile(o['--out'], JSON.stringify(ob, null, 2) + '\n', {flag: 'wx'});
        io.out('Wrote node-reported block observation; inclusion proof, signature, review and outcome remain unverified.'); return 0;
      }
    }
    return 1;
  } catch (e) { io.err(e instanceof Error ? e.message : 'Command failed'); return 1; }
}

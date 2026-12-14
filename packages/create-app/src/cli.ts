import {scaffold} from './scaffold.ts';
export const usage = 'Usage: create-app <directory> --id <app-id> --publisher <g1...> --realm <gno.land/r/...> [--name <title>] [--network onyx-1|gnoland-1]';
export async function main(argv: string[], io = {out: console.log, err: console.error}): Promise<number> {
  try {
    const [dir, ...rest] = argv;
    if (!dir || dir.startsWith('--')) throw new Error(usage);
    const o: Record<string, string> = {};
    while (rest.length) { const k = rest.shift(), v = rest.shift(); if (!k?.startsWith('--') || !v || k in o || !['--id', '--publisher', '--realm', '--name', '--network'].includes(k)) throw new Error(usage); o[k.slice(2)] = v; }
    if (!o.id || !o.publisher || !o.realm) throw new Error(usage);
    const written = await scaffold({dir, id: o.id, publisher: o.publisher, realm: o.realm, name: o.name, network: o.network as 'onyx-1' | 'gnoland-1' | undefined});
    io.out(`Created ${written.length} files in ${dir}. Next: cd ${dir} && npm install && npm run check`);
    return 0;
  } catch (e) { io.err(e instanceof Error ? e.message : 'Failed'); return 1; }
}

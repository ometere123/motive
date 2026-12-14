#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"; tools_dir="${MOTIVE_TOOLS_DIR:-$root/.tools}"; gno_root="${GNOROOT:-$tools_dir/gno}"; key="$tools_dir/bin/gnokey"; dev="$tools_dir/bin/gnodev"; port=27659; tmp="$(mktemp -d)"
cleanup(){ if [[ -n "${node_pid:-}" ]]; then kill "$node_pid" 2>/dev/null || true; wait "$node_pid" 2>/dev/null || true; fi; rm -rf "$tmp"; }; trap cleanup EXIT
if curl -fsS --max-time 1 "http://127.0.0.1:$port/status" >/dev/null 2>&1; then echo 'local port occupied' >&2; exit 1; fi
for name in publisher other; do printf 'local-only-password\nlocal-only-password\n' | "$key" add -home "$tmp/keys" -insecure-password-stdin -nobackup "$name" > "$tmp/keylog" 2>&1; done
addr=$("$key" list -home "$tmp/keys" | sed -n '/publisher/s/.*addr: \(g1[^ ]*\).*/\1/p'); [[ -n "$addr" ]]
(cd "$tmp" && exec "$dev" local -root "$gno_root" -home "$tmp/keys" -no-watch -no-web -no-examples -node-rpc-listener "127.0.0.1:$port" "$root/contracts/registry" > "$tmp/node.log" 2>&1) & node_pid=$!
for i in $(seq 1 100); do if grep -q 'node is ready' "$tmp/node.log" && curl -fsS --max-time 1 "http://127.0.0.1:$port/status" > "$tmp/status" 2>/dev/null; then break; fi; sleep .1; done
python3 - "$tmp/status" <<'PY'
import json,sys
assert json.load(open(sys.argv[1]))['result']['node_info']['network']=='dev'
PY
query(){ "$key" query -remote "127.0.0.1:$port" "$@"; }
call(){ local signer="$1"; shift; printf 'local-only-password\n' | "$key" maketx call -home "$tmp/keys" -insecure-password-stdin -remote "127.0.0.1:$port" -chainid dev -simulate skip -gas-fee 50000ugnot -gas-wanted 50000000 -pkgpath gno.land/r/motivefixture/registry "$@" "$signer" 2>&1; }
digest=$(printf hello | sha256sum | cut -d ' ' -f 1); digest2=$(printf world | sha256sum | cut -d ' ' -f 1)
call publisher -func Publish -args app -args sample -args 1 -args "$digest" -args hello > "$tmp/v1"; grep -q 'OK!' "$tmp/v1"
query vm/qeval -data "gno.land/r/motivefixture/registry.Get(\"$addr\", \"app\", \"sample\", 1)" > "$tmp/before"
call publisher -func Publish -args app -args sample -args 1 -args "$digest" -args hello > "$tmp/dup" || true; grep -q 'version must advance by one' "$tmp/dup"
call publisher -func Publish -args app -args sample -args 2 -args "$digest" -args changed > "$tmp/bad" || true; grep -q 'digest mismatch' "$tmp/bad"
call publisher -func Publish -args app -args sample -args 2 -args "$digest2" -args world > "$tmp/v2"; grep -q 'OK!' "$tmp/v2"
query vm/qeval -data "gno.land/r/motivefixture/registry.Get(\"$addr\", \"app\", \"sample\", 1)" > "$tmp/after"; cmp -s "$tmp/before" "$tmp/after"
call other -func Deprecate -args app -args sample -args 1 > "$tmp/other" || true; grep -q 'entry not found' "$tmp/other"
fork(){ call other -func Fork -args app -args derived -args "$digest2" -args world -args "$addr" -args sample -args 1 -args "$1"; }
fork "$digest2" > "$tmp/wrong" || true
grep -q 'invalid parent' "$tmp/wrong"
fork "$digest" > "$tmp/fork"
grep -q 'OK!' "$tmp/fork"
query vm/qrender -data 'gno.land/r/motivefixture/registry:0' > "$tmp/page"
grep -Fq "$addr:app:sample:1:$digest|776f726c64" "$tmp/page"
call publisher -func Deprecate -args app -args sample -args 1 > "$tmp/deprecate"; grep -q 'OK!' "$tmp/deprecate"
query vm/qeval -data "gno.land/r/motivefixture/registry.Get(\"$addr\", \"app\", \"sample\", 1)" > "$tmp/deprecated"; grep -q hello "$tmp/deprecated"; grep -q '(true bool)' "$tmp/deprecated"
printf 'PASS: local registry identity, immutable v1/v2, duplicate and digest rejection, owner deprecation, parent digest and fork provenance.\n'

# Exercise the browser decoder against actual registered bytes. Both signers
# are disposable test identities. The payload names its intended target network,
# but this registry and all calls in this test exist only on dev.
cd "$root"
other=$("$key" list -home "$tmp/keys" | sed -n '/other/s/.*addr: \(g1[^ ]*\).*/\1/p')
node --input-type=module - "$other" "$tmp" <<'JS'
import {manifestSchema} from './packages/core/index.ts';
import {readFileSync,writeFileSync} from 'node:fs';
const [publisher,tmp]=process.argv.slice(2);
const app=manifestSchema.parse({...JSON.parse(readFileSync('examples/apps/wrap.json')),publisher,id:'local-review'});
writeFileSync(tmp+'/manifest',JSON.stringify(app));
JS
payload=$(cat "$tmp/manifest")
hash=$(sha256sum "$tmp/manifest" | cut -d ' ' -f 1)
for signer in publisher other; do
 call "$signer" -func Publish -args app -args local-review -args 1 -args "$hash" -args "$payload" > "$tmp/manifest-$signer"
 grep -q 'OK!' "$tmp/manifest-$signer"
 grep -E 'TX HASH:|GAS USED:|TOTAL TX COST:' "$tmp/manifest-$signer"
done
node --input-type=module - "$port" "$tmp" <<'JS'
import {decodePage} from './packages/core/registry.ts';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [port,tmp]=process.argv.slice(2);
assert.equal(port,'27659');
const query=new URLSearchParams({path:'"vm/qrender"',data:JSON.stringify(btoa('gno.land/r/motivefixture/registry:0'))});
const raw=await fetch('http://127.0.0.1:'+port+'/abci_query?'+query,{redirect:'error',signal:AbortSignal.timeout(4000)});
const base=(await raw.json()).result.response.ResponseBase;
assert.equal(base.Error,null);
const page=await decodePage(Buffer.from(base.Data,'base64').toString('utf8'));
assert.equal(page.total,5);
assert.deepEqual(page.apps,[JSON.parse(readFileSync(tmp+'/manifest'))]);
console.log('PASS: live dev registry page returned two claimed copies. Only the matching signing identity was admitted by the host decoder.');
JS

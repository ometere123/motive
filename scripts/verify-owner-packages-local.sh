#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
tools="$root/.tools"; key="$tools/bin/gnokey"; dev="$tools/bin/gnodev"; port=27661
owner=g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5
bundle="$root/release-artifacts/$owner"
tmp="$(mktemp -d)"
cleanup(){ if [[ -n "${node_pid:-}" ]]; then kill "$node_pid" 2>/dev/null || true; wait "$node_pid" 2>/dev/null || true; fi; rm -rf "$tmp"; }; trap cleanup EXIT
[[ -f "$bundle/manifest.json" ]] || { echo 'Prepare address-specific source bundle first.' >&2; exit 1; }
python3 - "$bundle" <<'PYVERIFY'
import hashlib,json,pathlib,sys
bundle=pathlib.Path(sys.argv[1]); manifest=json.loads((bundle/'manifest.json').read_text())
assert manifest['owner']=='g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5'
for item in manifest['files']:
    sub={'outcomes.gno':'outcomes','guard.gno':'dokimi','registry.gno':'registry'}[item['source']]
    for name,expected in [(item['source'],item['sourceSha256']),('gnomod.toml',item['gnomodSha256'])]:
        assert hashlib.sha256((bundle/sub/name).read_bytes()).hexdigest()==expected, f'digest mismatch: {sub}/{name}'
PYVERIFY
if curl -fsS --max-time 1 "http://127.0.0.1:$port/status" >/dev/null 2>&1; then echo 'local port occupied' >&2; exit 1; fi
printf '%s  %s\n' 877871b61380924179300d62091524574d52b3cb01e4f8dcfbfd951c1c99594c "$root/integration-sources/dokimi/r/dokimi.gno" | sha256sum -c - >/dev/null
printf '%s  %s\n' fb01506da4c2a507906f7697ef37213c13437a622c797e0bb70bcfa83d3bc4a1 "$root/integration-sources/dokimi/p/dokimi.gno" | sha256sum -c - >/dev/null
printf 'local-only-password\nlocal-only-password\n' | "$key" add -home "$tmp/keys" -insecure-password-stdin -nobackup localtest > "$tmp/keylog" 2>&1
(cd "$tmp" && exec "$dev" local -root "$tools/gno" -home "$tmp/keys" -no-watch -no-web -node-rpc-listener "127.0.0.1:$port" -paths gno.land/r/gnoland/wugnot > "$tmp/node.log" 2>&1) & node_pid=$!
for i in $(seq 1 300); do if grep -q 'node is ready' "$tmp/node.log" && curl -fsS --max-time 1 "http://127.0.0.1:$port/status" > "$tmp/status" 2>/dev/null; then break; fi; sleep .1; done
python3 - "$tmp/status" <<'PY'
import json,sys
assert json.load(open(sys.argv[1]))['result']['node_info']['network']=='dev'
PY
query(){ "$key" query -remote "127.0.0.1:$port" "$@"; }
query vm/qeval -data 'gno.land/r/gnoland/wugnot.BalanceOf("g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5")' > "$tmp/bootstrap"
addpkg(){
 local dir="$1" path="$2" label="$3"
 if ! printf 'local-only-password\n' | "$key" maketx addpkg -home "$tmp/keys" -insecure-password-stdin -remote "127.0.0.1:$port" -chainid dev -simulate skip -gas-fee 200000ugnot -gas-wanted 200000000 -max-deposit 50000000ugnot -pkgdir "$dir" -pkgpath "$path" localtest > "$tmp/$label" 2>&1; then cat "$tmp/$label"; return 1; fi
 if ! grep -q 'OK!' "$tmp/$label"; then cat "$tmp/$label"; return 1; fi
 printf '%s: ' "$label"; grep -E 'TX HASH:|GAS USED:|STORAGE FEE:|TOTAL TX COST:' "$tmp/$label" || true
 if [[ -n "${MOTIVE_EVIDENCE_DIR:-}" ]]; then mkdir -p "$MOTIVE_EVIDENCE_DIR"; cp "$tmp/$label" "$MOTIVE_EVIDENCE_DIR/$label.txt"; fi
}
addpkg "$root/integration-sources/dokimi/p" gno.land/p/g1v9mz7rtgkvwkw90ey6496h5fk6pj6cgyawkvft/dokimi/v1 dependency-p
addpkg "$root/integration-sources/dokimi/r" gno.land/r/g1v9mz7rtgkvwkw90ey6496h5fk6pj6cgyawkvft/dokimi/v1 dependency-r
addpkg "$bundle/outcomes" "gno.land/r/$owner/motive/outcomes/v1" outcomes
addr=$("$key" list -home "$tmp/keys" | sed -n '/localtest/s/.*addr: \(g1[^ ]*\).*/\1/p')
query auth/accounts/"$addr" > "$tmp/before"
python3 - "$tmp" "$root" "$bundle" "$addr" <<'BATCH'
import sys,json,pathlib,hashlib
tmp,root,bundle=map(pathlib.Path,sys.argv[1:4])
raw=(root/'evidence/onyx-proposal/registry-and-dokimi.unsigned.json').read_bytes()
assert hashlib.sha256(raw).hexdigest()=='4c4f8c5cf1d096a849dc595737e0b5c6f6b4f2f0b9da76789f0baf8c83da80be'
tx=json.loads(raw)
for msg,name in zip(tx['msg'],['registry','dokimi'],strict=True):
    for f in msg['package']['files']:
        assert f['body']==(bundle/name/f['name']).read_text()
    msg['creator']=sys.argv[4]
(tmp/'batch.json').write_text(json.dumps(tx))
data=(tmp/'before').read_text()
account=json.loads(data[data.index('{'):])['BaseAccount']
(tmp/'numbers').write_text(account['account_number']+' '+account['sequence']+'\n')
BATCH
read -r number sequence < "$tmp/numbers"
printf 'local-only-password\n' | "$key" sign -quiet -home "$tmp/keys" -insecure-password-stdin -tx-path "$tmp/batch.json" -chainid dev -account-number "$number" -account-sequence "$sequence" localtest
"$key" broadcast -remote "127.0.0.1:$port" "$tmp/batch.json" > "$tmp/result"
cat "$tmp/result"
grep -q '^OK!' "$tmp/result"
for package in registry dokimioutcomes; do
 query vm/qfuncs -data "gno.land/r/$owner/motive/$package/v1" > "$tmp/$package.interface"
done
grep -q 'Fork' "$tmp/registry.interface"
grep -q 'AssertPlan' "$tmp/dokimioutcomes.interface"

# Exercise the actual browser compiler against these package paths. Only the
# signature domain and observation source are replaced with disposable dev state.
cd "$root"
for flow in team research; do
 query auth/accounts/"$addr" > "$tmp/account"
 curl -fsS --max-time 3 "http://127.0.0.1:$port/status" > "$tmp/status"
 node --input-type=module - "$tmp" "$flow" <<'JS'
import {compilePayment,loadDeployment} from '@motive-gno/sdk';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [tmp,flow]=process.argv.slice(2);
const dep=loadDeployment({schemaVersion:1,status:'ACTIVE',network:'onyx-1',canonicalAddress:'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5',packages:{}},'onyx-1');
const raw=readFileSync(tmp+'/account','utf8');
const a=JSON.parse(raw.slice(raw.indexOf('{'))).BaseAccount;
const status=JSON.parse(readFileSync(tmp+'/status')).result;
assert.equal(status.node_info.network,'dev');
const experiment={title:'Navigation',hypothesis:'Fewer steps',metric:'Completion',control:'Classic',variant:'Short',direction:'increase',target:'5',sample:'100'};
const payments={payment:{recipient:'g14a0y9a64dugh3l7hneshdxr4w0rfkkww9ls35p',amount:'17'},team:[{recipient:'g107eem5jpqrklstpwgdhn5mh0acp67zd49h3vfx',amount:'23'},{recipient:'g104eg0rfq5lguumljngzkstwzmqvglcp2c9gg3r',amount:'11'},{recipient:'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5',amount:'19'}],reserve:'10000'};
const plan=compilePayment({network:'onyx-1',signer:a.address,wrap:'1000',...flow==='team'?payments:{experiment}},
 {height:status.sync_info.latest_block_height,native:a.coins.replace(/ugnot$/,''),...flow==='team'?{wrapped:'0',recipientBalance:'0',teamBalances:['0','0','0']}:{wrapped:'1000',count:'0'}},dep);
writeFileSync(tmp+'/flow.json',JSON.stringify(plan.tx));
writeFileSync(tmp+'/nonce',a.account_number+' '+a.sequence+'\n');
JS
 read -r number sequence < "$tmp/nonce"
 printf 'local-only-password\n' | "$key" sign -quiet -home "$tmp/keys" -insecure-password-stdin -tx-path "$tmp/flow.json" -chainid dev -account-number "$number" -account-sequence "$sequence" localtest
 "$key" broadcast -dry-run -remote "127.0.0.1:$port" "$tmp/flow.json" > "$tmp/dry" 2>&1 || { tail -c 800 "$tmp/dry"; exit 1; }
 grep -q '^OK!' "$tmp/dry"
 "$key" broadcast -remote "127.0.0.1:$port" "$tmp/flow.json" > "$tmp/result" 2>&1 || { tail -c 800 "$tmp/result"; exit 1; }
 grep -q '^OK!' "$tmp/result"
 echo "Local $flow compiled review"
 grep -E 'TX HASH:|GAS USED:|STORAGE FEE:|TOTAL TX COST:' "$tmp/result"
 query vm/qeval -data "gno.land/r/gnoland/wugnot.BalanceOf(\"$addr\")" > "$tmp/wrapped"
 if [[ "$flow" == team ]]; then
   grep -q '(1000 int64)' "$tmp/wrapped"
   query auth/accounts/g14a0y9a64dugh3l7hneshdxr4w0rfkkww9ls35p | grep '"coins": "17ugnot"'
   query auth/accounts/g107eem5jpqrklstpwgdhn5mh0acp67zd49h3vfx | grep '"coins": "23ugnot"'
   query auth/accounts/g104eg0rfq5lguumljngzkstwzmqvglcp2c9gg3r | grep '"coins": "11ugnot"'
   query auth/accounts/"$owner" | grep '"coins": "19ugnot"'
 else
   grep -q '(2000 int64)' "$tmp/wrapped"
   query vm/qeval -data 'gno.land/r/g1v9mz7rtgkvwkw90ey6496h5fk6pj6cgyawkvft/dokimi/v1.Count()' | grep '(1 int)'
 fi
done

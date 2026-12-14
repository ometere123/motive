#!/usr/bin/env bash
set -euo pipefail
# Isolated throwaway chain and keybase only. Never use a public RPC here.
root="$(cd "$(dirname "$0")/.." && pwd)"
tools_dir="${MOTIVE_TOOLS_DIR:-$root/.tools}"
gno_root="${GNOROOT:-$tools_dir/gno}"
key="$tools_dir/bin/gnokey"; dev="$tools_dir/bin/gnodev"
tmp="$(mktemp -d)"; port=27657
if curl -fsS --max-time 1 "http://127.0.0.1:$port/status" >/dev/null 2>&1; then echo "local test port occupied" >&2; exit 1; fi
cleanup() { if [[ -n "${node_pid:-}" ]]; then kill "$node_pid" 2>/dev/null || true; wait "$node_pid" 2>/dev/null || true; fi; rm -rf "$tmp"; }
trap cleanup EXIT
printf 'local-only-password\nlocal-only-password\n' | "$key" add -home "$tmp/keys" -insecure-password-stdin -nobackup localtest > "$tmp/add" 2>&1
printf 'local-only-password\nlocal-only-password\n' | "$key" add -home "$tmp/keys" -insecure-password-stdin -nobackup other > "$tmp/add-other" 2>&1
addr=$("$key" list -home "$tmp/keys" | sed -n '/localtest/s/.*addr: \(g1[^ ]*\).*/\1/p')
[[ -n "$addr" ]]
(cd "$tmp" && exec "$dev" local -root "$gno_root" -home "$tmp/keys" -no-watch -no-web -no-examples -node-rpc-listener "127.0.0.1:$port" "$root/contracts/fixture" "$root/contracts/guard" "$root/contracts/intermediary" "$root/contracts/registry" > "$tmp/node.log" 2>&1) & node_pid=$!
for i in $(seq 1 100); do if grep -q "node is ready" "$tmp/node.log" && curl -fsS --max-time 1 "http://127.0.0.1:$port/status" > "$tmp/status" 2>/dev/null; then break; fi; sleep .1; done
python3 - "$tmp/status" <<'PY'
import json,sys
assert json.load(open(sys.argv[1]))['result']['node_info']['network']=='dev'
PY
query() { "$key" query -remote "127.0.0.1:$port" "$@"; }
query auth/accounts/"$addr" > "$tmp/account"
python3 - "$tmp/account" "$tmp/account.json" <<'PY'
import json,sys
s=open(sys.argv[1]).read(); json.dump(json.loads(s[s.index('{'):])['BaseAccount'],open(sys.argv[2],'w'))
PY
cp "$tmp/account.json" "$tmp/previous.json"
for outcome in indirect fail success; do
python3 - "$tmp/account.json" "$addr" "$outcome" "$tmp/tx.json" <<'PY'
import json,sys
account=json.load(open(sys.argv[1])); addr=sys.argv[2]; outcome=sys.argv[3]; end='2' if outcome=='fail' else '1'
def call(path,fn,args): return {'@type':'/vm.m_call','caller':addr,'send':'','max_deposit':'','pkg_path':'gno.land/r/motivefixture/'+path,'func':fn,'args':args}
middle=call('intermediary','Attempt',[]) if outcome=='indirect' else call('counter','Increment',[])
tx={'msg':[call('guard','CheckCounter',['0']),middle,call('guard','CheckCounter',[end])], 'fee':{'gas_wanted':'50000000','gas_fee':'2000000ugnot'},'signatures':None,'memo':''}
json.dump(tx,open(sys.argv[4],'w'),separators=(',',':'))
PY
num=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["account_number"])' "$tmp/account.json")
seq=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["sequence"])' "$tmp/account.json")
printf 'local-only-password\n' | "$key" sign -quiet -home "$tmp/keys" -insecure-password-stdin -tx-path "$tmp/tx.json" -chainid dev -account-number "$num" -account-sequence "$seq" localtest > /dev/null
"$key" broadcast -remote "127.0.0.1:$port" "$tmp/tx.json" > "$tmp/$outcome" 2>&1 || true
query vm/qrender -data 'gno.land/r/motivefixture/counter:' > "$tmp/state"
query auth/accounts/"$addr" > "$tmp/account"
python3 - "$tmp/account" "$tmp/account.json" <<'PY'
import json,sys
s=open(sys.argv[1]).read(); json.dump(json.loads(s[s.index('{'):])['BaseAccount'],open(sys.argv[2],'w'))
PY
python3 - "$tmp/previous.json" "$tmp/account.json" "$outcome" <<'PYACCOUNT'
import json,sys
before=json.load(open(sys.argv[1])); after=json.load(open(sys.argv[2]))
assert int(after["sequence"]) == int(before["sequence"]) + 1
assert int(before["coins"].removesuffix("ugnot")) - int(after["coins"].removesuffix("ugnot")) >= 2000000
PYACCOUNT
cp "$tmp/account.json" "$tmp/previous.json"
if [[ $outcome == indirect ]]; then
  grep -q 'msg:1,success:false' "$tmp/$outcome"; grep -q 'invalid non-origin call' "$tmp/$outcome"; grep -q 'data: 0' "$tmp/state"
elif [[ $outcome == fail ]]; then
  grep -q 'counter assertion failed' "$tmp/$outcome"; grep -q 'msg:1,success:true' "$tmp/$outcome"; grep -q 'data: 0' "$tmp/state"
else
  grep -q 'OK!' "$tmp/$outcome"; grep -q 'data: 1' "$tmp/state"
fi
printf '%s: ' "$outcome"; grep 'TX HASH:' "$tmp/$outcome"
done
printf 'PASS: intermediary rejected; final failure rolled back the preceding mutation; corrected transaction committed. Local fixtures only.\n'
recipient=g14a0y9a64dugh3l7hneshdxr4w0rfkkww9ls35p
for outcome in fail success; do
python3 - "$addr" "$recipient" "$outcome" "$tmp/bank-tx.json" <<'PYTX'
import json,sys
addr,to,outcome,path=sys.argv[1:]
amount='2' if outcome=='fail' else '1'
tx={'msg':[{'@type':'/bank.MsgSend','from_address':addr,'to_address':to,'amount':'1ugnot'}, {'@type':'/vm.m_call','caller':addr,'send':'','max_deposit':'','pkg_path':'gno.land/r/motivefixture/guard','func':'CheckNativeAtLeast','args':[to,amount]}], 'fee':{'gas_wanted':'50000000','gas_fee':'2000000ugnot'},'signatures':None,'memo':''}
json.dump(tx,open(path,'w'),separators=(',',':'))
PYTX
num=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["account_number"])' "$tmp/account.json")
seq=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["sequence"])' "$tmp/account.json")
printf 'local-only-password\n' | "$key" sign -quiet -home "$tmp/keys" -insecure-password-stdin -tx-path "$tmp/bank-tx.json" -chainid dev -account-number "$num" -account-sequence "$seq" localtest > /dev/null
"$key" broadcast -remote "127.0.0.1:$port" "$tmp/bank-tx.json" > "$tmp/bank-$outcome" 2>&1 || true
query auth/accounts/"$recipient" > "$tmp/recipient"
query auth/accounts/"$addr" > "$tmp/account"
python3 - "$tmp/account" "$tmp/account.json" <<'PYACCOUNT'
import json,sys
s=open(sys.argv[1]).read(); json.dump(json.loads(s[s.index('{'):])['BaseAccount'],open(sys.argv[2],'w'))
PYACCOUNT
if [[ $outcome == fail ]]; then
  grep -q 'native balance assertion failed' "$tmp/bank-$outcome"; grep -q 'msg:0,success:true' "$tmp/bank-$outcome"; grep -q 'data: null' "$tmp/recipient"
else
  grep -q 'OK!' "$tmp/bank-$outcome"; grep -q '"coins": "1ugnot"' "$tmp/recipient"
fi
printf 'bank-%s: ' "$outcome"; grep 'TX HASH:' "$tmp/bank-$outcome"
done
printf 'PASS: native send rolled back and corrected native send committed. Local fixtures only.\n'


# Registry calls use only this throwaway loopback chain.
digest=$(printf hello | sha256sum | cut -d ' ' -f 1)
registry_call() {
  local signer="$1"; shift
  printf 'local-only-password\n' | "$key" maketx call -home "$tmp/keys" -insecure-password-stdin -remote "127.0.0.1:$port" -chainid dev -simulate skip -gas-fee 2000000ugnot -gas-wanted 50000000 -pkgpath gno.land/r/motivefixture/registry "$@" "$signer" 2>&1
}
registry_call localtest -func Publish -args app -args sample -args 1 -args "$digest" -args hello > "$tmp/publish"
grep -q 'OK!' "$tmp/publish"
registry_call localtest -func Publish -args app -args sample -args 1 -args "$digest" -args hello > "$tmp/duplicate" || true
grep -q 'version must advance by one' "$tmp/duplicate"
registry_call localtest -func Publish -args app -args sample -args 2 -args "$digest" -args altered > "$tmp/bad-digest" || true
grep -q 'digest mismatch' "$tmp/bad-digest"
query vm/qeval -data "gno.land/r/motivefixture/registry.Get(\"$addr\", \"app\", \"sample\", 1)" > "$tmp/v1-before"
digest2=$(printf world | sha256sum | cut -d ' ' -f 1)
registry_call localtest -func Publish -args app -args sample -args 2 -args "$digest2" -args world > "$tmp/publish-v2"
grep -q 'OK!' "$tmp/publish-v2"
query vm/qeval -data "gno.land/r/motivefixture/registry.Get(\"$addr\", \"app\", \"sample\", 1)" > "$tmp/v1-after"
cmp -s "$tmp/v1-before" "$tmp/v1-after"
grep -q 'hello' "$tmp/v1-after"
registry_call other -func Deprecate -args app -args sample -args 1 > "$tmp/unauthorized" || true
grep -q 'entry not found' "$tmp/unauthorized"
registry_call localtest -func Deprecate -args app -args sample -args 1 > "$tmp/deprecate"
grep -q 'OK!' "$tmp/deprecate"
query vm/qeval -data "gno.land/r/motivefixture/registry.Get(\"$addr\", \"app\", \"sample\", 1)" > "$tmp/deprecated-entry"
grep -q 'hello' "$tmp/deprecated-entry"
grep -q '(true bool)' "$tmp/deprecated-entry"
printf 'PASS: local registry v1/v2 immutability, duplicate and digest rejection, owner-only deprecation. Prototype only.\n'
